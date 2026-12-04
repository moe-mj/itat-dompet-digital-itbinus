using Backend.Data;
using Backend.DTOs;
using Microsoft.EntityFrameworkCore;

namespace Backend.Services;

public class WalletService(AppDbContext db)
{
    private readonly AppDbContext _db = db;

    public async Task<WalletResponse> GetMyWalletAsync(Guid idUser)
    {
        var wallet =
            await _db
                .Wallets.AsNoTracking()
                .Where(x => x.IdUser == idUser)
                .Select(x => new WalletResponse
                {
                    IdWallet = x.IdWallet,
                    Balance = x.Balance,
                    UpdatedAt = x.UpdatedAt,
                })
                .FirstOrDefaultAsync()
            ?? throw new ApiException(404, "Wallet tidak ditemukan");
        return wallet;
    }
}
