using Backend.DTOs;
using Backend.Entities;
using Backend.Extensions;
using Backend.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Backend.Controllers;

[ApiController]
[Authorize(Roles = UserRole.User)]
[Route("api/v1/transfers")]
public class TransferController(TransferService service) : ControllerBase
{
    private readonly TransferService _service = service;

    [HttpPost]
    [ProducesResponseType(typeof(TransactionResultResponse), StatusCodes.Status201Created)]
    [ProducesResponseType(typeof(TransactionResultResponse), StatusCodes.Status200OK)]
    public async Task<IActionResult> Transfer(
        [FromHeader(Name = "Idempotency-Key")] string? idempotencyKey,
        TransferRequest request
    )
    {
        var result = await _service.TransferAsync(User.GetUserId(), idempotencyKey, request);
        return result.ToContentResult();
    }
}
