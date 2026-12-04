namespace Backend.Data;

using Backend.Entities;
using Microsoft.EntityFrameworkCore;

public static class DbSeeder
{
    public static async Task SeedAsync(AppDbContext db)
    {
        if (await db.Users.AnyAsync())
        {
            return;
        }

        var users = new[]
        {
            new User
            {
                Name = "Admin",
                Email = "admin@gmail.com",
                PasswordHash = BCrypt.Net.BCrypt.HashPassword("Admin123!"),
                Role = UserRole.Admin,
            },
            new User
            {
                Name = "Mahasiswa",
                Email = "mahasiswa@gmail.com",
                PasswordHash = BCrypt.Net.BCrypt.HashPassword("User123!"),
                Role = UserRole.User,
            },
            new User
            {
                Name = "Kantin",
                Email = "kantin@gmail.com",
                PasswordHash = BCrypt.Net.BCrypt.HashPassword("User123!"),
                Role = UserRole.User,
            },
        };

        foreach (var user in users)
        {
            db.Users.Add(user);
            db.Wallets.Add(new Wallet { User = user });
        }

        await db.SaveChangesAsync();
    }
}
