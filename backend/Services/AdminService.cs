using Backend.Data;
using Backend.DTOs;
using Backend.Extensions;
using Microsoft.EntityFrameworkCore;

namespace Backend.Services;

public class AdminService(AppDbContext db)
{
    private readonly AppDbContext _db = db;

    public async Task<List<UserResponse>> GetUsersAsync()
    {
        return await _db
            .Users.AsNoTracking()
            .OrderBy(x => x.CreatedAt)
            .Select(x => new UserResponse
            {
                IdUser = x.IdUser,
                Name = x.Name,
                Email = x.Email,
                Role = x.Role,
                CreatedAt = x.CreatedAt,
            })
            .ToListAsync();
    }

    public async Task<PagedResponse<AdminTransactionResponse>> GetTransactionsAsync(
        PaginationRequest request
    )
    {
        var query = _db
            .Transactions.AsNoTracking()
            .OrderByDescending(x => x.CreatedAt)
            .ThenByDescending(x => x.IdTransaction)
            .Select(x => new AdminTransactionResponse
            {
                IdTransaction = x.IdTransaction,
                Type = x.Type,
                Amount = x.Amount,
                Status = x.Status,
                Note = x.Note,
                FromName = x.FromWallet != null ? x.FromWallet.User.Name : null,
                FromEmail = x.FromWallet != null ? x.FromWallet.User.Email : null,
                ToName = x.ToWallet.User.Name,
                ToEmail = x.ToWallet.User.Email,
                CreatedByName = x.CreatedByUser.Name,
                IdempotencyKey = x.IdempotencyKey,
                CreatedAt = x.CreatedAt,
            });

        return await query.ToPagedAsync(request);
    }
}
