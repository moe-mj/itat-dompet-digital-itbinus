namespace Backend.Entities;

using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

[Table("Wallet")]
public class Wallet
{
    [Key]
    public Guid IdWallet { set; get; }

    public Guid IdUser { set; get; }

    public User User { set; get; } = null!;

    public long Balance { set; get; }

    public DateTime UpdatedAt { set; get; } = DateTime.UtcNow;

    public ICollection<Transaction> SentTransactions { set; get; } = [];

    public ICollection<Transaction> ReceivedTransactions { set; get; } = [];

    public ICollection<LedgerEntry> LedgerEntries { set; get; } = [];
}
