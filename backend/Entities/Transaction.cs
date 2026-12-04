namespace Backend.Entities;

using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;
using Microsoft.EntityFrameworkCore;

[Table("Transaction")]
[Index(nameof(IdempotencyKey), IsUnique = true)]
public class Transaction
{
    [Key]
    public Guid IdTransaction { set; get; }

    [MaxLength(10)]
    public string Type { set; get; } = string.Empty;

    public Guid? IdFromWallet { set; get; }

    public Wallet? FromWallet { set; get; }

    public Guid IdToWallet { set; get; }

    public Wallet ToWallet { set; get; } = null!;

    public long Amount { set; get; }

    [MaxLength(10)]
    public string Status { set; get; } = TransactionStatus.Success;

    [MaxLength(255)]
    public string? Note { set; get; }

    public Guid IdempotencyKey { set; get; }

    public Guid IdCreatedBy { set; get; }

    public User CreatedByUser { set; get; } = null!;

    public DateTime CreatedAt { set; get; } = DateTime.UtcNow;

    public ICollection<LedgerEntry> LedgerEntries { set; get; } = [];
}
