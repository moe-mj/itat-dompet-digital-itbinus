using Backend.Entities;
using Backend.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Backend.Controllers;

[ApiController]
[Authorize(Roles = UserRole.User)]
[Route("api/v1/user")]
public class UserController(UserService service) : ControllerBase
{
    private readonly UserService _service = service;

    [HttpGet("lookup")]
    public async Task<IActionResult> Lookup([FromQuery] string email)
    {
        var result = await _service.LookupByEmailAsync(email);
        return Ok(result);
    }
}
