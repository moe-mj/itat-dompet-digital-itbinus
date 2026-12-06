using Backend.DTOs;
using Backend.Entities;
using Backend.Extensions;
using Backend.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Backend.Controllers;

[ApiController]
[Authorize(Roles = UserRole.Admin)]
[Route("api/v1/admin")]
public class AdminController(AdminService service, TopupService topupService) : ControllerBase
{
    private readonly AdminService _service = service;
    private readonly TopupService _topupService = topupService;

    [HttpGet("users")]
    public async Task<IActionResult> GetUsers()
    {
        var result = await _service.GetUsersAsync();
        return Ok(result);
    }

    [HttpGet("transactions")]
    public async Task<IActionResult> GetTransactions([FromQuery] PaginationRequest request)
    {
        var result = await _service.GetTransactionsAsync(request);
        return Ok(result);
    }

    [HttpPost("topups")]
    [ProducesResponseType(typeof(TransactionResultResponse), StatusCodes.Status201Created)]
    [ProducesResponseType(typeof(TransactionResultResponse), StatusCodes.Status200OK)]
    public async Task<IActionResult> Topup(
        [FromHeader(Name = "Idempotency-Key")] string? idempotencyKey,
        TopupRequest request
    )
    {
        var result = await _topupService.TopupAsync(User.GetUserId(), idempotencyKey, request);
        return result.ToContentResult();
    }
}
