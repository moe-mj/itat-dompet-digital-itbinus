namespace Backend.DTOs;

public class TransactionResponse
{
    public Guid IdTransaction { set; get; }
    public string Type { set; get; } = string.Empty;

    // DEBIT = money left my wallet, CREDIT = money came into my wallet
    public string? Direction { set; get; }
    public long Amount { set; get; }
    public string Status { set; get; } = string.Empty;
    public string? Note { set; get; }
    public string? CounterpartyName { set; get; }
    public long? BalanceAfter { set; get; }
    public DateTime CreatedAt { set; get; }
}

public class AdminTransactionResponse
{
    public Guid IdTransaction { set; get; }
    public string Type { set; get; } = string.Empty;
    public long Amount { set; get; }
    public string Status { set; get; } = string.Empty;
    public string? Note { set; get; }
    public string? FromName { set; get; }
    public string? FromEmail { set; get; }
    public string ToName { set; get; } = string.Empty;
    public string ToEmail { set; get; } = string.Empty;
    public string CreatedByName { set; get; } = string.Empty;
    public Guid IdempotencyKey { set; get; }
    public DateTime CreatedAt { set; get; }
}
