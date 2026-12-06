using System.Security.Claims;
using Backend.Services;

namespace Backend.Extensions;

public static class ClaimPrincipal
{
    public static Guid GetUserId(this ClaimsPrincipal principal)
    {
        string? value = principal.FindFirstValue(ClaimTypes.NameIdentifier);

        if (!Guid.TryParse(value, out Guid idUser))
        {
            throw new ApiException(401, "Invalid token");
        }
        return idUser;
    }
}
