using Backend.Data;
using Backend.DTOs;
using Backend.Entities;
using Microsoft.EntityFrameworkCore;

namespace Backend.Services;

public class TopupService(AppDbContext db, IdempotencyService idempotencyService)
{
    private readonly AppDbContext _db = db;
    private readonly IdempotencyService _idempotencyService = idempotencyService;

    public async Task<IdempotentResponse> TopupAsync(
        Guid idAdmin,
        string? idempotencyKey,
        TopupRequest request
    )
    {
        Guid key = IdempotencyService.ParseKey(idempotencyKey);
        string? note = TransactionRules.ValidateAndNormalize(request.Amount, request.Note);

        if (request.IdUser == Guid.Empty)
        {
            throw new ApiException(400, "User wajib diisi");
        }

        var pending = new PendingTransaction
        {
            Type = TransactionType.Topup,
            Amount = request.Amount,
            Note = note,
            IdCreatedBy = idAdmin,
        };

        string requestHash = IdempotencyService.Hash(
            TransactionType.Topup,
            request.IdUser,
            request.Amount,
            note
        );

        return await _idempotencyService.ExecuteAsync(
            key,
            idAdmin,
            requestHash,
            pending,
            async () =>
            {
                await _db.Database.ExecuteSqlInterpolatedAsync(
                    $@"SELECT ""IdWallet"" FROM ""Wallet""
                       WHERE ""IdUser"" = {request.IdUser}
                       FOR UPDATE"
                );

                // Read after the lock, so the balance is the latest committed one
                var wallet =
                    await _db
                        .Wallets.Include(x => x.User)
                        .FirstOrDefaultAsync(x => x.IdUser == request.IdUser)
                    ?? throw new ApiException(404, "User tidak ditemukan");

                pending.IdToWallet = wallet.IdWallet;

                DateTime now = DateTime.UtcNow;

                wallet.Balance += request.Amount;
                wallet.UpdatedAt = now;

                // A top up has no sender wallet: the money comes from outside the system
                var newTransaction = new Transaction
                {
                    IdTransaction = Guid.NewGuid(),
                    Type = TransactionType.Topup,
                    IdFromWallet = null,
                    IdToWallet = wallet.IdWallet,
                    Amount = request.Amount,
                    Status = TransactionStatus.Success,
                    Note = note,
                    IdempotencyKey = key,
                    IdCreatedBy = idAdmin,
                    CreatedAt = now,
                };

                _db.Transactions.Add(newTransaction);

                _db.LedgerEntries.Add(
                    new LedgerEntry
                    {
                        IdLedgerEntry = Guid.NewGuid(),
                        IdTransaction = newTransaction.IdTransaction,
                        IdWallet = wallet.IdWallet,
                        Direction = LedgerDirection.Credit,
                        Amount = request.Amount,
                        BalanceAfter = wallet.Balance,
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
                    ToName = wallet.User.Name,
                    BalanceAfter = wallet.Balance,
                    CreatedAt = now,
                };
            }
        );
    }
}
