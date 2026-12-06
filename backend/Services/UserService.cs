using Backend.Data;
using Backend.DTOs;
using Microsoft.EntityFrameworkCore;

namespace Backend.Services;

public class UserService(AppDbContext db)
{
    private readonly AppDbContext _db = db;

    public async Task<UserLookupResponse> LookupByEmailAsync(string email)
    {
        string normalizedEmail = email.Trim().ToLower();

        if (string.IsNullOrWhiteSpace(normalizedEmail))
        {
            throw new ApiException(400, "Email wajib diisi");
        }

        var user = await _db
            .Users.AsNoTracking()
            .Where(x => x.Email == normalizedEmail && x.Wallet != null)
            .Select(x => new UserLookupResponse
            {
                IdUser = x.IdUser,
                Name = x.Name,
                Email = x.Email,
            })
            .FirstOrDefaultAsync();

        if (user == null)
        {
            throw new ApiException(404, "Penerima tidak ditemukan");
        }

        return user;
    }
}
