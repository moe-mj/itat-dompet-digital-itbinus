using Backend.Extensions;
using Backend.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Backend.Controllers;

[ApiController]
[Authorize]
[Route("api/v1/wallet")]
public class WalletController(WalletService service) : ControllerBase
{
    private readonly WalletService _service = service;

    [HttpGet("me")]
    public async Task<IActionResult> GetMyWallet()
    {
        var result = await _service.GetMyWalletAsync(User.GetUserId());
        return Ok(result);
    }
}
