using Backend.Data;
using Backend.DTOs;
using Backend.Entities;
using Microsoft.EntityFrameworkCore;

namespace Backend.Services;

public class TransferService(AppDbContext db, IdempotencyService idempotencyService)
{
    private readonly AppDbContext _db = db;
    private readonly IdempotencyService _idempotencyService = idempotencyService;

    public async Task<IdempotentResponse> TransferAsync(
        Guid idUser,
        string? idempotencyKey,
        TransferRequest request
    )
    {
        Guid key = IdempotencyService.ParseKey(idempotencyKey);
        string? note = TransactionRules.ValidateAndNormalize(request.Amount, request.Note);

        if (request.IdToUser == Guid.Empty)
        {
            throw new ApiException(400, "Penerima wajib diisi");
        }

        if (request.IdToUser == idUser)
        {
            throw new ApiException(400, "Tidak dapat transfer ke diri sendiri");
        }

        var pending = new PendingTransaction
        {
            Type = TransactionType.Transfer,
            Amount = request.Amount,
            Note = note,
            IdCreatedBy = idUser,
        };

        string requestHash = IdempotencyService.Hash(
            TransactionType.Transfer,
            request.IdToUser,
            request.Amount,
            note
        );

        return await _idempotencyService.ExecuteAsync(
            key,
            idUser,
            requestHash,
            pending,
            async () =>
            {
                // Lock both wallets, always in the same order (by id), so two opposite transfers
                // at the same time can never wait for each other forever
                await _db.Database.ExecuteSqlInterpolatedAsync(
                    $@"SELECT ""IdWallet"" FROM ""Wallet""
                       WHERE ""IdUser"" IN ({idUser}, {request.IdToUser})
                       ORDER BY ""IdWallet""
                       FOR UPDATE"
                );

                // Read after the lock, so the balances are the latest committed ones
                var wallets = await _db
                    .Wallets.Include(x => x.User)
                    .Where(x => x.IdUser == idUser || x.IdUser == request.IdToUser)
                    .ToListAsync();

                var sender =
                    wallets.FirstOrDefault(x => x.IdUser == idUser)
                    ?? throw new ApiException(404, "Wallet pengirim tidak ditemukan");

                var receiver =
                    wallets.FirstOrDefault(x => x.IdUser == request.IdToUser)
                    ?? throw new ApiException(404, "Penerima tidak ditemukan");

                pending.IdFromWallet = sender.IdWallet;
                pending.IdToWallet = receiver.IdWallet;

                if (sender.Balance < request.Amount)
                {
                    throw new ApiException(422, "Saldo tidak cukup");
                }

                DateTime now = DateTime.UtcNow;

                sender.Balance -= request.Amount;
                sender.UpdatedAt = now;

                receiver.Balance += request.Amount;
                receiver.UpdatedAt = now;

                var newTransaction = new Transaction
                {
                    IdTransaction = Guid.NewGuid(),
                    Type = TransactionType.Transfer,
                    IdFromWallet = sender.IdWallet,
                    IdToWallet = receiver.IdWallet,
                    Amount = request.Amount,
                    Status = TransactionStatus.Success,
                    Note = note,
                    IdempotencyKey = key,
                    IdCreatedBy = idUser,
                    CreatedAt = now,
                };

                _db.Transactions.Add(newTransaction);

                _db.LedgerEntries.Add(
                    new LedgerEntry
                    {
                        IdLedgerEntry = Guid.NewGuid(),
                        IdTransaction = newTransaction.IdTransaction,
                        IdWallet = sender.IdWallet,
                        Direction = LedgerDirection.Debit,
                        Amount = request.Amount,
                        BalanceAfter = sender.Balance,
                        CreatedAt = now,
                    }
                );

                _db.LedgerEntries.Add(
                    new LedgerEntry
                    {
                        IdLedgerEntry = Guid.NewGuid(),
                        IdTransaction = newTransaction.IdTransaction,
                        IdWallet = receiver.IdWallet,
                        Direction = LedgerDirection.Credit,
                        Amount = request.Amount,
                        BalanceAfter = receiver.Balance,
                        CreatedAt = now,
                    }
                );

                return new TransactionResultResponse
                {
                    IdTransaction = newTransaction.IdTransaction,
                    Type = newTransaction.Type,
                    Amount = newTransaction.Amount,
                    Status = newTransaction.Status,
                    Note = newTransaction.Note,
                    ToName = receiver.User.Name,
                    BalanceAfter = sender.Balance,
                    CreatedAt = now,
                };
            }
        );
    }
}
