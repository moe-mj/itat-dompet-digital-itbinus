using System.Net;
using System.Net.Http.Json;
using Backend.Entities;
using Backend.Tests.Infrastructure;
using Microsoft.EntityFrameworkCore;

namespace Backend.Tests;

/// <summary>
/// KASUS KHUSUS 1 — "Klik dua kali":
/// request pembayaran yang sama (Idempotency-Key sama) hanya boleh memotong saldo SEKALI.
/// </summary>
[Collection(ApiCollection.Name)]
public class TransferIdempotencyTests(ApiFixture fixture)
{
    private readonly ApiFactory _api = fixture.Factory;

    private static HttpRequestMessage TransferRequest(Guid key, Guid toUser, long amount, string? note = "makan siang")
    {
        var request = new HttpRequestMessage(HttpMethod.Post, "/api/v1/transfers")
        {
            Content = JsonContent.Create(new { idToUser = toUser, amount, note }),
        };
        request.Headers.Add("Idempotency-Key", key.ToString());
        return request;
    }

    [Fact]
    public async Task Request_sama_dikirim_dua_kali_saldo_hanya_terpotong_sekali()
    {
        var sender = await _api.CreateUserAsync(balance: 100_000);
        var kantin = await _api.CreateUserAsync();
        var client = await _api.LoginAsync(sender);
        var key = Guid.NewGuid();

        var first = await client.SendAsync(TransferRequest(key, kantin.Id, 25_000));
        var second = await client.SendAsync(TransferRequest(key, kantin.Id, 25_000));

        Assert.Equal(HttpStatusCode.Created, first.StatusCode);
        Assert.Equal(HttpStatusCode.OK, second.StatusCode); // jawaban ulang, bukan transaksi baru
        Assert.Equal(await first.Content.ReadAsStringAsync(), await second.Content.ReadAsStringAsync());

        Assert.Equal(75_000, await _api.GetBalanceAsync(sender.Id));
        Assert.Equal(25_000, await _api.GetBalanceAsync(kantin.Id));

        await using var db = ApiFactory.CreateDbContext();
        Assert.Equal(1, await db.Transactions.CountAsync(x => x.IdempotencyKey == key));
        Assert.Equal(2, await db.LedgerEntries.CountAsync(x => x.Transaction.IdempotencyKey == key));
    }

    [Fact]
    public async Task Sepuluh_request_sama_dikirim_bersamaan_saldo_hanya_terpotong_sekali()
    {
        var sender = await _api.CreateUserAsync(balance: 100_000);
        var kantin = await _api.CreateUserAsync();
        var client = await _api.LoginAsync(sender);
        var key = Guid.NewGuid();

        // Simulasi sinyal lemah: tombol Bayar ditekan berkali-kali / aplikasi retry otomatis
        var responses = await Task.WhenAll(
            Enumerable.Range(0, 10).Select(_ => client.SendAsync(TransferRequest(key, kantin.Id, 25_000)))
        );
        var codes = responses.Select(x => x.StatusCode).ToList();

        Assert.Single(codes, c => c == HttpStatusCode.Created);
        Assert.All(codes, c => Assert.Contains(c, new[] { HttpStatusCode.Created, HttpStatusCode.OK, HttpStatusCode.Conflict }));

        Assert.Equal(75_000, await _api.GetBalanceAsync(sender.Id));
        Assert.Equal(25_000, await _api.GetBalanceAsync(kantin.Id));

        await using var db = ApiFactory.CreateDbContext();
        Assert.Equal(1, await db.Transactions.CountAsync(x => x.IdempotencyKey == key));

        // Setelah selesai, retry dengan key yang sama selalu mendapat 200 dan saldo tetap
        var retry = await client.SendAsync(TransferRequest(key, kantin.Id, 25_000));
        Assert.Equal(HttpStatusCode.OK, retry.StatusCode);
        Assert.Equal(75_000, await _api.GetBalanceAsync(sender.Id));
    }

    [Fact]
    public async Task Key_sama_dengan_isi_berbeda_ditolak_422()
    {
        var sender = await _api.CreateUserAsync(balance: 100_000);
        var kantin = await _api.CreateUserAsync();
        var client = await _api.LoginAsync(sender);
        var key = Guid.NewGuid();

        var first = await client.SendAsync(TransferRequest(key, kantin.Id, 10_000));
        var second = await client.SendAsync(TransferRequest(key, kantin.Id, 50_000));

        Assert.Equal(HttpStatusCode.Created, first.StatusCode);
        Assert.Equal(HttpStatusCode.UnprocessableEntity, second.StatusCode);
        Assert.Equal(90_000, await _api.GetBalanceAsync(sender.Id));
    }

    [Fact]
    public async Task Transfer_tanpa_Idempotency_Key_ditolak_400()
    {
        var sender = await _api.CreateUserAsync(balance: 100_000);
        var kantin = await _api.CreateUserAsync();
        var client = await _api.LoginAsync(sender);

        var response = await client.PostAsJsonAsync(
            "/api/v1/transfers",
            new { idToUser = kantin.Id, amount = 10_000 }
        );

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        Assert.Equal(100_000, await _api.GetBalanceAsync(sender.Id));
    }

    [Fact]
    public async Task Topup_admin_dengan_key_sama_hanya_menambah_saldo_sekali()
    {
        var admin = await _api.CreateUserAsync(UserRole.Admin);
        var user = await _api.CreateUserAsync();
        var client = await _api.LoginAsync(admin);
        var key = Guid.NewGuid();

        HttpRequestMessage Topup()
        {
            var request = new HttpRequestMessage(HttpMethod.Post, "/api/v1/admin/topups")
            {
                Content = JsonContent.Create(new { idUser = user.Id, amount = 50_000 }),
            };
            request.Headers.Add("Idempotency-Key", key.ToString());
            return request;
        }

        var first = await client.SendAsync(Topup());
        var second = await client.SendAsync(Topup());

        Assert.Equal(HttpStatusCode.Created, first.StatusCode);
        Assert.Equal(HttpStatusCode.OK, second.StatusCode);
        Assert.Equal(50_000, await _api.GetBalanceAsync(user.Id));
    }
}
