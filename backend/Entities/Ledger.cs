namespace Backend.Entities;

using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

[Table("LedgerEntry")]
public class LedgerEntry
{
    [Key]
    public Guid IdLedgerEntry { set; get; }

    public Guid IdTransaction { set; get; }

    public Transaction Transaction { set; get; } = null!;

    public Guid IdWallet { set; get; }

    public Wallet Wallet { set; get; } = null!;

    [MaxLength(10)]
    public string Direction { set; get; } = string.Empty;

    public long Amount { set; get; }

    public long BalanceAfter { set; get; }

    public DateTime CreatedAt { set; get; } = DateTime.UtcNow;
}
