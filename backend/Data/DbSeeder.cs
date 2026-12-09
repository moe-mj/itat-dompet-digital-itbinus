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

        var admin = new User
        {
            IdUser = Guid.NewGuid(),
            Name = "Admin",
            Email = "admin@gmail.com",
            PasswordHash = BCrypt.Net.BCrypt.HashPassword("Admin123!"),
            Role = UserRole.Admin,
        };
        var mahasiswa = new User
        {
            IdUser = Guid.NewGuid(),
            Name = "Mahasiswa",
            Email = "mahasiswa@gmail.com",
            PasswordHash = BCrypt.Net.BCrypt.HashPassword("User123!"),
            Role = UserRole.User,
        };
        var kantin = new User
        {
            IdUser = Guid.NewGuid(),
            Name = "Kantin",
            Email = "kantin@gmail.com",
            PasswordHash = BCrypt.Net.BCrypt.HashPassword("User123!"),
            Role = UserRole.User,
        };

        var wallets = new Dictionary<Guid, Wallet>();

        foreach (var user in new[] { admin, mahasiswa, kantin })
        {
            db.Users.Add(user);
            var wallet = new Wallet { IdWallet = Guid.NewGuid(), User = user, IdUser = user.IdUser };
            db.Wallets.Add(wallet);
            wallets[user.IdUser] = wallet;
        }

        // Data contoh: dicatat lengkap (idempotency key + transaksi + ledger),
        // sama seperti transaksi yang dibuat lewat API
        DateTime start = DateTime.UtcNow.AddDays(-3);

        AddTopup(db, admin, wallets[mahasiswa.IdUser], 150_000, "Saldo awal semester", start);
        AddTopup(db, admin, wallets[kantin.IdUser], 20_000, "Modal kembalian", start.AddMinutes(5));
        AddTransfer(db, mahasiswa, wallets[mahasiswa.IdUser], wallets[kantin.IdUser], 18_000, "Nasi goreng", start.AddDays(1));
        AddTransfer(db, mahasiswa, wallets[mahasiswa.IdUser], wallets[kantin.IdUser], 7_000, "Es teh", start.AddDays(2));

        await db.SaveChangesAsync();
    }

    private static void AddTopup(AppDbContext db, User admin, Wallet to, long amount, string note, DateTime at)
    {
        to.Balance += amount;
        to.UpdatedAt = at;

        var trx = NewTransaction(db, admin, TransactionType.Topup, null, to, amount, note, at);
        AddLedger(db, trx, to, LedgerDirection.Credit, amount, at);
    }

    private static void AddTransfer(
        AppDbContext db,
        User sender,
        Wallet from,
        Wallet to,
        long amount,
        string note,
        DateTime at
    )
    {
        from.Balance -= amount;
        from.UpdatedAt = at;
        to.Balance += amount;
        to.UpdatedAt = at;

        var trx = NewTransaction(db, sender, TransactionType.Transfer, from, to, amount, note, at);
        AddLedger(db, trx, from, LedgerDirection.Debit, amount, at);
        AddLedger(db, trx, to, LedgerDirection.Credit, amount, at);
    }

    private static Transaction NewTransaction(
        AppDbContext db,
        User createdBy,
        string type,
        Wallet? from,
        Wallet to,
        long amount,
        string note,
        DateTime at
    )
    {
        var key = new IdempotencyKey
        {
            Key = Guid.NewGuid(),
            User = createdBy,
            IdUser = createdBy.IdUser,
            RequestHash = "seed",
            Status = IdempotencyStatus.Done,
            ResponseCode = 201,
            ResponseBody = "{}",
            CreatedAt = at,
            ExpiresAt = at.AddHours(24),
        };
        db.IdempotencyKeys.Add(key);

        var trx = new Transaction
        {
            IdTransaction = Guid.NewGuid(),
            Type = type,
            IdFromWallet = from?.IdWallet,
            IdToWallet = to.IdWallet,
            Amount = amount,
            Status = TransactionStatus.Success,
            Note = note,
            IdempotencyKey = key.Key,
            IdCreatedBy = createdBy.IdUser,
            CreatedAt = at,
        };
        db.Transactions.Add(trx);
        return trx;
    }

    private static void AddLedger(
        AppDbContext db,
        Transaction trx,
        Wallet wallet,
        string direction,
        long amount,
        DateTime at
    )
    {
        db.LedgerEntries.Add(
            new LedgerEntry
            {
                IdLedgerEntry = Guid.NewGuid(),
                IdTransaction = trx.IdTransaction,
                IdWallet = wallet.IdWallet,
                Direction = direction,
                Amount = amount,
                // Saldo dihitung berurutan, jadi nilai saat ini = saldo setelah transaksi ini
                BalanceAfter = wallet.Balance,
                CreatedAt = at,
            }
        );
    }
}
