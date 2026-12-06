namespace Backend.DTOs;

public class TransferRequest
{
    public Guid IdToUser { set; get; }
    public long Amount { set; get; }
    public string? Note { set; get; }
}

public class TopupRequest
{
    public Guid IdUser { set; get; }
    public long Amount { set; get; }
    public string? Note { set; get; }
}

public class TransactionResultResponse
{
    public Guid IdTransaction { set; get; }
    public string Type { set; get; } = string.Empty;
    public long Amount { set; get; }
    public string Status { set; get; } = string.Empty;
    public string? Note { set; get; }
    public string ToName { set; get; } = string.Empty;

    // The sender's balance after a transfer, the receiver's balance after a top up
    public long BalanceAfter { set; get; }
    public DateTime CreatedAt { set; get; }
}
