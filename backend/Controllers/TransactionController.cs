using Backend.DTOs;
using Backend.Extensions;
using Backend.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Backend.Controllers;

[ApiController]
[Authorize]
[Route("api/v1/transaction")]
public class TransactionController(TransactionService service) : ControllerBase
{
    private readonly TransactionService _service = service;

    [HttpGet("me")]
    public async Task<IActionResult> GetMyTransactions([FromQuery] PaginationRequest request)
    {
        var result = await _service.GetMyTransactionsAsync(User.GetUserId(), request);
        return Ok(result);
    }
}
