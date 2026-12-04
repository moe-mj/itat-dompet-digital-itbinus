using Backend.Entities;
using Backend.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Backend.Controllers;

[ApiController]
[Authorize(Roles = UserRole.Admin)]
[Route("api/v1/admin")]
public class AdminController(AdminService service) : ControllerBase
{
    private readonly AdminService _service = service;

    [HttpGet("users")]
    public async Task<IActionResult> GetUsers()
    {
        var result = await _service.GetUsersAsync();
        return Ok(result);
    }
}
