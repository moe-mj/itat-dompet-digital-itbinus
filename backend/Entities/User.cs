namespace Backend.Entities;

using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
using Microsoft.EntityFrameworkCore;

[Table("User")]
[Index(nameof(Email), IsUnique = true)]
public class User
{
    [Key]
    public Guid IdUser { set; get; }

    [MaxLength(100)]
    public string Name { set; get; } = string.Empty;

    [MaxLength(255)]
    public string Email { set; get; } = string.Empty;

    [MaxLength(255)]
    public string PasswordHash { set; get; } = string.Empty;

    [MaxLength(10)]
    public string Role { set; get; } = UserRole.User;

    public DateTime CreatedAt { set; get; } = DateTime.UtcNow;

    public Wallet? Wallet { set; get; }

    public ICollection<IdempotencyKey> IdempotencyKeys { set; get; } = [];

    public ICollection<Transaction> CreatedTransactions { set; get; } = [];
}
