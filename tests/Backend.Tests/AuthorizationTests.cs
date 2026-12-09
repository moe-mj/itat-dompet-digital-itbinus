using System.Net;
using System.Net.Http.Json;
using Backend.Entities;
using Backend.Tests.Infrastructure;

namespace Backend.Tests;

/// <summary>Login dengan role: pengguna biasa tidak bisa memanggil endpoint admin.</summary>
[Collection(ApiCollection.Name)]
public class AuthorizationTests(ApiFixture fixture)
{
    private readonly ApiFactory _api = fixture.Factory;

    [Theory]
    [InlineData("GET", "/api/v1/admin/users")]
    [InlineData("GET", "/api/v1/admin/transactions")]
    [InlineData("POST", "/api/v1/admin/topups")]
    public async Task Pengguna_biasa_tidak_bisa_memanggil_endpoint_admin_403(string method, string path)
    {
        var user = await _api.CreateUserAsync();
        var client = await _api.LoginAsync(user);

        var request = new HttpRequestMessage(new HttpMethod(method), path);
        if (method == "POST")
        {
            request.Content = JsonContent.Create(new { idUser = user.Id, amount = 1_000_000 });
            request.Headers.Add("Idempotency-Key", Guid.NewGuid().ToString());
        }

        var response = await client.SendAsync(request);

        Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
        Assert.Equal(0, await _api.GetBalanceAsync(user.Id));
    }

    [Theory]
    [InlineData("/api/v1/wallet/me")]
    [InlineData("/api/v1/transaction/me")]
    [InlineData("/api/v1/admin/transactions")]
    public async Task Tanpa_token_ditolak_401(string path)
    {
        var client = _api.CreateClient();

        var response = await client.GetAsync(path);

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task Password_salah_ditolak_401()
    {
        var user = await _api.CreateUserAsync();
        var client = _api.CreateClient();

        var response = await client.PostAsJsonAsync(
            "/api/v1/auth/login",
            new { email = user.Email, password = "salah-password" }
        );

        Assert.Equal(HttpStatusCode.Unauthorized, response.StatusCode);
    }

    [Fact]
    public async Task Admin_bisa_melihat_semua_transaksi()
    {
        var admin = await _api.CreateUserAsync(UserRole.Admin);
        var client = await _api.LoginAsync(admin);

        var response = await client.GetAsync("/api/v1/admin/transactions");

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
    }
}
