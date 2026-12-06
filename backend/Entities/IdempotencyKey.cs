namespace Backend.Entities;

using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

[Table("IdempotencyKey")]
public class IdempotencyKey
{
    [Key]
    public Guid Key { set; get; }

    public Guid IdUser { set; get; }

    public User User { set; get; } = null!;

    [MaxLength(64)]
    public string RequestHash { set; get; } = string.Empty;

    [MaxLength(15)]
    public string Status { set; get; } = IdempotencyStatus.Processing;

    public int? ResponseCode { set; get; }

    [Column(TypeName = "jsonb")]
    public string? ResponseBody { set; get; }

    public DateTime CreatedAt { set; get; } = DateTime.UtcNow;

    public DateTime ExpiresAt { set; get; } = DateTime.UtcNow.AddHours(24);

    public Transaction? Transaction { set; get; }
}
