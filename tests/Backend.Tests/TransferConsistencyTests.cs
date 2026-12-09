using System.Net;
using System.Net.Http.Json;
using Backend.Entities;
using Backend.Tests.Infrastructure;
using Microsoft.EntityFrameworkCore;

namespace Backend.Tests;

/// <summary>
/// KASUS KHUSUS 2 — saldo tidak boleh minus dan uang tidak boleh hilang.
/// Jika transfer gagal di tengah jalan, saldo pengirim harus kembali utuh.
/// </summary>
[Collection(ApiCollection.Name)]
public class TransferConsistencyTests(ApiFixture fixture)
{
    private readonly ApiFactory _api = fixture.Factory;

    private static HttpRequestMessage TransferRequest(Guid key, Guid toUser, long amount)
    {
        var request = new HttpRequestMessage(HttpMethod.Post, "/api/v1/transfers")
        {
            Content = JsonContent.Create(new { idToUser = toUser, amount }),
        };
        request.Headers.Add("Idempotency-Key", key.ToString());
        return request;
    }

    [Fact]
    public async Task Transfer_gagal_di_tengah_semua_perubahan_dirollback()
    {
        var sender = await _api.CreateUserAsync(balance: 100_000);
        var kantin = await _api.CreateUserAsync(balance: 5_000);
        var client = await _api.LoginAsync(sender);
        var key = Guid.NewGuid();

        // Error disuntikkan saat baris ledger akan ditulis: saldo sudah diubah
        // dan baris transaksi sudah di-INSERT di dalam DB transaction yang sama
        _api.Faults.FailNextLedgerInsert();
        HttpResponseMessage response;
        try
        {
            response = await client.SendAsync(TransferRequest(key, kantin.Id, 40_000));
        }
        finally
        {
            _api.Faults.Reset();
        }

        Assert.True(_api.Faults.TransactionInsertedBeforeFailure, "Kegagalan harus terjadi di tengah proses");
        Assert.Equal(HttpStatusCode.InternalServerError, response.StatusCode);

        // Saldo kedua pihak utuh, tidak ada uang yang hilang
        Assert.Equal(100_000, await _api.GetBalanceAsync(sender.Id));
        Assert.Equal(5_000, await _api.GetBalanceAsync(kantin.Id));

        await using (var db = ApiFactory.CreateDbContext())
        {
            // Tidak ada ledger, transaksi tercatat FAILED, key berstatus FAILED
            Assert.Equal(0, await db.LedgerEntries.CountAsync(x => x.Transaction.IdempotencyKey == key));
            var trx = await db.Transactions.AsNoTracking().SingleAsync(x => x.IdempotencyKey == key);
            Assert.Equal(TransactionStatus.Failed, trx.Status);
            var keyRow = await db.IdempotencyKeys.AsNoTracking().SingleAsync(x => x.Key == key);
            Assert.Equal(IdempotencyStatus.Failed, keyRow.Status);
        }

        // Retry dengan key yang sama mendapat jawaban gagal yang sama dan tetap tidak memotong saldo
        var replay = await client.SendAsync(TransferRequest(key, kantin.Id, 40_000));
        Assert.Equal(HttpStatusCode.InternalServerError, replay.StatusCode);
        Assert.Equal(100_000, await _api.GetBalanceAsync(sender.Id));

        // Coba lagi dengan key baru (seperti yang dilakukan frontend) berhasil normal
        var retry = await client.SendAsync(TransferRequest(Guid.NewGuid(), kantin.Id, 40_000));
        Assert.Equal(HttpStatusCode.Created, retry.StatusCode);
        Assert.Equal(60_000, await _api.GetBalanceAsync(sender.Id));
        Assert.Equal(45_000, await _api.GetBalanceAsync(kantin.Id));
    }

    [Fact]
    public async Task Saldo_tidak_cukup_ditolak_422_dan_saldo_tidak_berubah()
    {
        var sender = await _api.CreateUserAsync(balance: 10_000);
        var kantin = await _api.CreateUserAsync();
        var client = await _api.LoginAsync(sender);

        var response = await client.SendAsync(TransferRequest(Guid.NewGuid(), kantin.Id, 10_001));

        Assert.Equal(HttpStatusCode.UnprocessableEntity, response.StatusCode);
        Assert.Equal(10_000, await _api.GetBalanceAsync(sender.Id));
        Assert.Equal(0, await _api.GetBalanceAsync(kantin.Id));
    }

    [Fact]
    public async Task Banyak_transfer_berbeda_bersamaan_saldo_tidak_pernah_minus()
    {
        var sender = await _api.CreateUserAsync(balance: 100_000);
        var kantin = await _api.CreateUserAsync();
        var client = await _api.LoginAsync(sender);

        // 5 pembayaran BERBEDA @30.000 dari saldo 100.000: hanya 3 yang boleh berhasil
        var responses = await Task.WhenAll(
            Enumerable.Range(0, 5).Select(_ => client.SendAsync(TransferRequest(Guid.NewGuid(), kantin.Id, 30_000)))
        );

        Assert.Equal(3, responses.Count(x => x.StatusCode == HttpStatusCode.Created));
        Assert.Equal(2, responses.Count(x => x.StatusCode == HttpStatusCode.UnprocessableEntity));
        Assert.Equal(10_000, await _api.GetBalanceAsync(sender.Id));
        Assert.Equal(90_000, await _api.GetBalanceAsync(kantin.Id));
    }

    [Theory]
    [InlineData(0)]
    [InlineData(-5_000)]
    public async Task Nominal_nol_atau_negatif_ditolak_400(long amount)
    {
        var sender = await _api.CreateUserAsync(balance: 10_000);
        var kantin = await _api.CreateUserAsync();
        var client = await _api.LoginAsync(sender);

        var response = await client.SendAsync(TransferRequest(Guid.NewGuid(), kantin.Id, amount));

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        Assert.Equal(10_000, await _api.GetBalanceAsync(sender.Id));
    }

    [Fact]
    public async Task Penerima_tidak_ada_ditolak_404()
    {
        var sender = await _api.CreateUserAsync(balance: 10_000);
        var client = await _api.LoginAsync(sender);

        var response = await client.SendAsync(TransferRequest(Guid.NewGuid(), Guid.NewGuid(), 1_000));

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
        Assert.Equal(10_000, await _api.GetBalanceAsync(sender.Id));
    }
}
