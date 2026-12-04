namespace Backend.DTOs;

public class LoginRequest
{
    public string Email { set; get; } = string.Empty;
    public string Password { set; get; } = string.Empty;
}

public class AuthResponse
{
    public string Token { set; get; } = string.Empty;
    public DateTime ExpiresAt { set; get; }
    public Guid UserId { set; get; }
    public string Name { set; get; } = string.Empty;
    public string Email { set; get; } = string.Empty;
    public string Role { set; get; } = string.Empty;
}
