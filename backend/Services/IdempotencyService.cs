using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using Backend.Data;
using Backend.DTOs;
using Backend.Entities;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Storage;
using Microsoft.Extensions.Caching.Memory;

namespace Backend.Services;

public class IdempotencyService(
    AppDbContext db,
    IMemoryCache cache,
    ILogger<IdempotencyService> logger
)
{
    private static readonly JsonSerializerOptions JsonOptions = new(JsonSerializerDefaults.Web);
    private static readonly TimeSpan KeyLifetime = TimeSpan.FromHours(24);

    private readonly AppDbContext _db = db;
    private readonly IMemoryCache _cache = cache;
    private readonly ILogger<IdempotencyService> _logger = logger;

    private sealed class CachedResponse
    {
        public string RequestHash { get; set; } = string.Empty;
        public string Body { get; set; } = string.Empty;
    }

    public static Guid ParseKey(string? value)
    {
        if (!Guid.TryParse(value, out Guid key) || key == Guid.Empty)
        {
            throw new ApiException(
                400,
                "Header Idempotency-Key wajib diisi dengan UUID yang valid"
            );
        }

        return key;
    }

    // Seal of the request content, to detect the same key
    public static string Hash(params object?[] parts)
    {
        string raw = string.Join("|", parts.Select(x => x?.ToString() ?? string.Empty));

        return Convert.ToHexString(SHA256.HashData(Encoding.UTF8.GetBytes(raw))).ToLowerInvariant();
    }

    public async Task<IdempotentResponse> ExecuteAsync(
        Guid key,
        Guid idUser,
        string requestHash,
        PendingTransaction pending,
        Func<Task<TransactionResultResponse>> action
    )
    {
        string cacheKey = $"idempotency:{idUser}:{key}";

        // Layer 2: a finished key is answered from memory, without touching the database.
        if (_cache.TryGetValue(cacheKey, out CachedResponse? cached) && cached != null)
        {
            EnsureSameRequest(cached.RequestHash, requestHash);

            return new IdempotentResponse { StatusCode = 200, Body = cached.Body };
        }

        // Layer 3: only one request can insert the key. This runs outside the money transaction
        DateTime now = DateTime.UtcNow;

        int inserted = await _db.Database.ExecuteSqlInterpolatedAsync(
            $@"INSERT INTO ""IdempotencyKey"" (""Key"", ""IdUser"", ""RequestHash"", ""Status"", ""CreatedAt"", ""ExpiresAt"")
               VALUES ({key}, {idUser}, {requestHash}, {IdempotencyStatus.Processing}, {now}, {now.Add(KeyLifetime)})
               ON CONFLICT (""Key"") DO NOTHING"
        );

        if (inserted == 0)
        {
            return await ReplayExistingAsync(key, idUser, requestHash, cacheKey);
        }

        await using var transaction = await _db.Database.BeginTransactionAsync();

        string body;

        try
        {
            var result = await action();
            body = JsonSerializer.Serialize(result, JsonOptions);

            // The key becomes DONE inside the same database transaction as the money movement,
            var keyRow = await _db.IdempotencyKeys.FirstAsync(x => x.Key == key);
            keyRow.Status = IdempotencyStatus.Done;
            keyRow.ResponseCode = 201;
            keyRow.ResponseBody = body;

            await _db.SaveChangesAsync();
            await transaction.CommitAsync();
        }
        catch (Exception ex)
        {
            int statusCode;
            string message;

            if (ex is ApiException apiException)
            {
                statusCode = apiException.StatusCode;
                message = apiException.Message;
            }
            else
            {
                _logger.LogError(ex, "Transaksi gagal untuk Idempotency-Key {Key}", key);

                statusCode = 500;
                message =
                    pending.Type == TransactionType.Topup
                        ? "Top up gagal, saldo tidak berubah"
                        : "Transfer gagal, saldo tidak berubah";
            }

            string failedBody = JsonSerializer.Serialize(new { message }, JsonOptions);

            await RollbackAndRecordFailureAsync(transaction, key, pending, statusCode, failedBody);

            return new IdempotentResponse { StatusCode = statusCode, Body = failedBody };
        }

        CacheResponse(cacheKey, requestHash, body);

        return new IdempotentResponse { StatusCode = 201, Body = body };
    }

    // The key already existed: answer the same way as the first time, or refuse
    private async Task<IdempotentResponse> ReplayExistingAsync(
        Guid key,
        Guid idUser,
        string requestHash,
        string cacheKey
    )
    {
        var existing =
            await _db
                .IdempotencyKeys.AsNoTracking()
                .FirstOrDefaultAsync(x => x.Key == key && x.IdUser == idUser)
            ?? throw new ApiException(400, "Idempotency-Key tidak valid, lakukan transaksi baru");
        EnsureSameRequest(existing.RequestHash, requestHash);

        if (existing.Status == IdempotencyStatus.Processing)
        {
            throw new ApiException(409, "Permintaan dengan key ini masih diproses");
        }

        string body = existing.ResponseBody ?? "{}";

        if (existing.Status == IdempotencyStatus.Done)
        {
            CacheResponse(cacheKey, requestHash, body);

            return new IdempotentResponse { StatusCode = 200, Body = body };
        }

        // FAILED: the same answer as the first time. To try again, the client needs a new key.
        return new IdempotentResponse { StatusCode = existing.ResponseCode ?? 500, Body = body };
    }

    private async Task RollbackAndRecordFailureAsync(
        IDbContextTransaction transaction,
        Guid key,
        PendingTransaction pending,
        int statusCode,
        string body
    )
    {
        try
        {
            // Undo everything: the balances, the ledger entries and the transaction row
            await transaction.RollbackAsync();
            _db.ChangeTracker.Clear();

            var keyRow = await _db.IdempotencyKeys.FirstAsync(x => x.Key == key);

            // The commit may have gone through even though we never saw its result
            if (keyRow.Status != IdempotencyStatus.Processing)
            {
                return;
            }

            keyRow.Status = IdempotencyStatus.Failed;
            keyRow.ResponseCode = statusCode;
            keyRow.ResponseBody = body;

            // Written after the rollback, in its own save: the money did not move, but the attempt
            // stays visible with status FAILED. It needs the wallets, so a request that failed before
            // them (such as an unknown receiver) only marks the key as FAILED.
            bool canRecord =
                pending.IdToWallet != null
                && (pending.Type == TransactionType.Topup || pending.IdFromWallet != null);

            if (canRecord)
            {
                _db.Transactions.Add(
                    new Transaction
                    {
                        IdTransaction = Guid.NewGuid(),
                        Type = pending.Type,
                        IdFromWallet = pending.IdFromWallet,
                        IdToWallet = pending.IdToWallet!.Value,
                        Amount = pending.Amount,
                        Status = TransactionStatus.Failed,
                        Note = pending.Note,
                        IdempotencyKey = key,
                        IdCreatedBy = pending.IdCreatedBy,
                        CreatedAt = DateTime.UtcNow,
                    }
                );
            }

            await _db.SaveChangesAsync();
        }
        catch (Exception ex)
        {
            _logger.LogError(
                ex,
                "Gagal mencatat transaksi yang gagal untuk Idempotency-Key {Key}",
                key
            );
        }
    }

    private void CacheResponse(string cacheKey, string requestHash, string body)
    {
        _cache.Set(
            cacheKey,
            new CachedResponse { RequestHash = requestHash, Body = body },
            KeyLifetime
        );
    }

    private static void EnsureSameRequest(string storedHash, string requestHash)
    {
        if (storedHash != requestHash)
        {
            throw new ApiException(
                422,
                "Key sudah dipakai untuk permintaan yang berbeda"
            );
        }
    }
}
