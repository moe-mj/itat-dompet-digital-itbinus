namespace Backend.DTOs;

// What the controller sends back: the status code and the JSON body
public class IdempotentResponse
{
    public int StatusCode { set; get; }
    public string Body { set; get; } = "{}";
}

public class PendingTransaction
{
    public string Type { set; get; } = string.Empty;
    public Guid? IdFromWallet { set; get; }
    public Guid? IdToWallet { set; get; }
    public long Amount { set; get; }
    public string? Note { set; get; }
    public Guid IdCreatedBy { set; get; }
}
