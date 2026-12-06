namespace Backend.DTOs;

public class WalletResponse
{
    public Guid IdWallet { set; get; }
    public long Balance { set; get; }
    public DateTime UpdatedAt { set; get; }
}
