namespace Backend.DTOs;

public class UserResponse
{
    public Guid IdUser { set; get; }
    public string Name { set; get; } = string.Empty;
    public string Email { set; get; } = string.Empty;
    public string Role { set; get; } = string.Empty;
    public DateTime CreatedAt { set; get; }
}

public class UserLookupResponse
{
    public Guid IdUser { set; get; }
    public string Name { set; get; } = string.Empty;
    public string Email { set; get; } = string.Empty;
}
