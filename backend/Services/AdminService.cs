using Backend.Data;
using Backend.DTOs;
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
}
