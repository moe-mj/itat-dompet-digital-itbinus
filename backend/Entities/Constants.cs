namespace Backend.Entities;

public static class UserRole
{
    public const string Admin = "ADMIN";
    public const string User = "USER";
}

public static class IdempotencyStatus
{
    public const string Processing = "PROCESSING";
    public const string Done = "DONE";
    public const string Failed = "FAILED";
}

public static class TransactionType
{
    public const string Topup = "TOPUP";
    public const string Transfer = "TRANSFER";
}

public static class TransactionStatus
{
    public const string Success = "SUCCESS";
    public const string Failed = "FAILED";
}

public static class LedgerDirection
{
    public const string Debit = "DEBIT";
    public const string Credit = "CREDIT";
}
