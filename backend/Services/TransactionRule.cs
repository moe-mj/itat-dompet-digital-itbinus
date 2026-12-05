namespace Backend.Services;

public static class TransactionRules
{
    public const long MaxAmount = 1000000000;
    public const int MaxNoteLength = 255;

    public static string? ValidateAndNormalize(long amount, string? note)
    {
        if (amount <= 0)
        {
            throw new ApiException(400, "Nominal harus lebih dari 0");
        }

        if (amount > MaxAmount)
        {
            throw new ApiException(400, "Nominal terlalu besar");
        }

        string? normalizedNote = string.IsNullOrWhiteSpace(note) ? null : note.Trim();

        if (normalizedNote != null && normalizedNote.Length > MaxNoteLength)
        {
            throw new ApiException(400, $"Catatan maksimal {MaxNoteLength} karakter");
        }

        return normalizedNote;
    }
}
