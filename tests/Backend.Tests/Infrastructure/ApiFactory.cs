using System.Data.Common;
using System.Net.Http.Headers;
using System.Net.Http.Json;
using System.Text.Json;
using Backend.Data;
using Backend.Entities;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Diagnostics;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;
using Npgsql;

namespace Backend.Tests.Infrastructure;

/// <summary>
/// Menjalankan backend asli (controller, middleware, JWT, service) di memori,
/// terhubung ke database PostgreSQL KHUSUS TEST.
/// Connection string diambil dari env TEST_DB_CONNECTION.
/// </summary>
public sealed class ApiFactory : WebApplicationFactory<Program>
{
    public const string DefaultConnection =
        "Host=localhost;Port=5432;Database=dompet_test;Username=postgres;Password=postgres";

    public static string ConnectionString { get; } =
        Environment.GetEnvironmentVariable("TEST_DB_CONNECTION") ?? DefaultConnection;

    public FaultInjector Faults { get; } = new();

    public ApiFactory()
    {
        // Program.cs membaca Jwt:Key sebelum host dibangun, jadi diisi lewat environment variable
        Environment.SetEnvironmentVariable("Jwt__Key", "test-secret-key-minimal-32-karakter-hs256!!");
        Environment.SetEnvironmentVariable("Jwt__Issuer", "DompetDigitalKampus.Test");
        Environment.SetEnvironmentVariable("Jwt__Audience", "DompetDigitalKampus.Test");
        Environment.SetEnvironmentVariable("ConnectionStrings__DefaultConnection", ConnectionString);
    }

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        // Bukan "Development", supaya seeder dan Swagger tidak ikut jalan saat test
        builder.UseEnvironment("Testing");

        builder.ConfigureServices(services =>
        {
            services.RemoveAll<DbContextOptions<AppDbContext>>();
            services.AddSingleton(Faults);
            services.AddDbContext<AppDbContext>(
                (sp, options) =>
                    options
                        // MaxBatchSize(1): setiap perintah SQL dikirim terpisah, sehingga
                        // kegagalan bisa disuntikkan SETELAH sebagian perubahan sudah tertulis
                        .UseNpgsql(ConnectionString, o => o.MaxBatchSize(1))
                        .AddInterceptors(sp.GetRequiredService<FaultInjector>())
            );
        });
    }

    /// <summary>DbContext terpisah untuk menyiapkan dan memeriksa data dari sisi test.</summary>
    public static AppDbContext CreateDbContext()
    {
        var options = new DbContextOptionsBuilder<AppDbContext>().UseNpgsql(ConnectionString).Options;
        return new AppDbContext(options);
    }

    public async Task ResetDatabaseAsync()
    {
        var builder = new NpgsqlConnectionStringBuilder(ConnectionString);

        // Pengaman: test menghapus database, jadi jangan pernah diarahkan ke database utama/Supabase
        if (builder.Database is null || !builder.Database.Contains("test", StringComparison.OrdinalIgnoreCase))
        {
            throw new InvalidOperationException(
                $"Nama database test harus mengandung kata 'test' (sekarang: '{builder.Database}'). " +
                "Atur env TEST_DB_CONNECTION ke database khusus test."
            );
        }

        await using var db = CreateDbContext();
        await db.Database.EnsureDeletedAsync();
        await db.Database.MigrateAsync();
    }

    /// <summary>Membuat user + wallet langsung di database dengan saldo awal tertentu.</summary>
    public async Task<TestUser> CreateUserAsync(string role = UserRole.User, long balance = 0)
    {
        string suffix = Guid.NewGuid().ToString("N")[..8];
        var user = new User
        {
            IdUser = Guid.NewGuid(),
            Name = $"{role.ToLower()}-{suffix}",
            Email = $"{role.ToLower()}-{suffix}@test.local",
            PasswordHash = BCrypt.Net.BCrypt.HashPassword(TestUser.Password, workFactor: 4),
            Role = role,
        };

        await using var db = CreateDbContext();
        db.Users.Add(user);
        db.Wallets.Add(new Wallet { IdWallet = Guid.NewGuid(), IdUser = user.IdUser, Balance = balance });
        await db.SaveChangesAsync();

        return new TestUser(user.IdUser, user.Email);
    }

    /// <summary>Login lewat endpoint asli dan mengembalikan HttpClient yang sudah membawa JWT.</summary>
    public async Task<HttpClient> LoginAsync(TestUser user)
    {
        var client = CreateClient();
        var response = await client.PostAsJsonAsync(
            "/api/v1/auth/login",
            new { email = user.Email, password = TestUser.Password }
        );
        response.EnsureSuccessStatusCode();

        var body = await response.Content.ReadFromJsonAsync<JsonElement>();
        string token = body.GetProperty("token").GetString()!;
        client.DefaultRequestHeaders.Authorization = new AuthenticationHeaderValue("Bearer", token);
        return client;
    }

    public async Task<long> GetBalanceAsync(Guid idUser)
    {
        await using var db = CreateDbContext();
        return await db.Wallets.AsNoTracking().Where(x => x.IdUser == idUser).Select(x => x.Balance).SingleAsync();
    }
}

public sealed record TestUser(Guid Id, string Email)
{
    public const string Password = "Test123!";
}

/// <summary>
/// Mensimulasikan "transfer gagal di tengah jalan": melempar error tepat saat
/// baris ledger akan ditulis, yaitu SETELAH saldo dan baris transaksi diproses.
/// </summary>
public sealed class FaultInjector : DbCommandInterceptor
{
    private volatile bool _failOnLedgerInsert;
    private volatile bool _transactionInsertedBeforeFailure;

    public bool TransactionInsertedBeforeFailure => _transactionInsertedBeforeFailure;

    public void FailNextLedgerInsert()
    {
        _transactionInsertedBeforeFailure = false;
        _failOnLedgerInsert = true;
    }

    public void Reset() => _failOnLedgerInsert = false;

    private void Check(DbCommand command)
    {
        if (!_failOnLedgerInsert)
        {
            return;
        }

        if (command.CommandText.Contains("INSERT INTO \"Transaction\""))
        {
            _transactionInsertedBeforeFailure = true;
        }

        if (command.CommandText.Contains("INSERT INTO \"LedgerEntry\""))
        {
            _failOnLedgerInsert = false;
            throw new InvalidOperationException("Simulasi: koneksi ke database putus di tengah transfer");
        }
    }

    public override InterceptionResult<int> NonQueryExecuting(
        DbCommand command, CommandEventData eventData, InterceptionResult<int> result)
    {
        Check(command);
        return base.NonQueryExecuting(command, eventData, result);
    }

    public override ValueTask<InterceptionResult<int>> NonQueryExecutingAsync(
        DbCommand command, CommandEventData eventData, InterceptionResult<int> result,
        CancellationToken cancellationToken = default)
    {
        Check(command);
        return base.NonQueryExecutingAsync(command, eventData, result, cancellationToken);
    }

    public override InterceptionResult<DbDataReader> ReaderExecuting(
        DbCommand command, CommandEventData eventData, InterceptionResult<DbDataReader> result)
    {
        Check(command);
        return base.ReaderExecuting(command, eventData, result);
    }

    public override ValueTask<InterceptionResult<DbDataReader>> ReaderExecutingAsync(
        DbCommand command, CommandEventData eventData, InterceptionResult<DbDataReader> result,
        CancellationToken cancellationToken = default)
    {
        Check(command);
        return base.ReaderExecutingAsync(command, eventData, result, cancellationToken);
    }
}

/// <summary>Satu factory + satu reset database untuk seluruh test (dijalankan berurutan).</summary>
public sealed class ApiFixture : IAsyncLifetime
{
    public ApiFactory Factory { get; } = new();

    public Task InitializeAsync() => Factory.ResetDatabaseAsync();

    public Task DisposeAsync()
    {
        Factory.Dispose();
        return Task.CompletedTask;
    }
}

[CollectionDefinition(Name)]
public sealed class ApiCollection : ICollectionFixture<ApiFixture>
{
    public const string Name = "api";
}
