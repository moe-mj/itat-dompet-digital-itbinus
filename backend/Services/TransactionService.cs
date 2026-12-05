using Backend.Data;
using Backend.DTOs;
using Backend.Entities;
using Backend.Extensions;
using Microsoft.EntityFrameworkCore;

namespace Backend.Services;

public class TransactionService(AppDbContext db)
{
    private readonly AppDbContext _db = db;

    public async Task<PagedResponse<TransactionResponse>> GetMyTransactionsAsync(
        Guid idUser,
        PaginationRequest request
    )
    {
        var query = _db
            .Transactions.AsNoTracking()
            .Where(x =>
                x.IdCreatedBy == idUser
                || (
                    x.Status == TransactionStatus.Success
                    && (
                        x.ToWallet.IdUser == idUser
                        || (x.FromWallet != null && x.FromWallet.IdUser == idUser)
                    )
                )
            )
            .OrderByDescending(x => x.CreatedAt)
            .ThenByDescending(x => x.IdTransaction)
            .Select(x => new TransactionResponse
            {
                IdTransaction = x.IdTransaction,
                Type = x.Type,
                Direction =
                    x.FromWallet != null && x.FromWallet.IdUser == idUser ? LedgerDirection.Debit
                    : x.ToWallet.IdUser == idUser ? LedgerDirection.Credit
                    : null,
                Amount = x.Amount,
                Status = x.Status,
                Note = x.Note,
                CounterpartyName =
                    x.FromWallet != null && x.FromWallet.IdUser == idUser ? x.ToWallet.User.Name
                    : x.ToWallet.IdUser == idUser
                        ? (x.FromWallet != null ? x.FromWallet.User.Name : x.CreatedByUser.Name)
                    : x.ToWallet.User.Name,
                // A failed transaction has no ledger entry, so this stays null
                BalanceAfter = x
                    .LedgerEntries.Where(l => l.Wallet.IdUser == idUser)
                    .Select(l => (long?)l.BalanceAfter)
                    .FirstOrDefault(),
                CreatedAt = x.CreatedAt,
            });

        return await query.ToPagedAsync(request);
    }
}
