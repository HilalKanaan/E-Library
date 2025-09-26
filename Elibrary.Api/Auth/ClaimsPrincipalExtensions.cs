// Elibrary.Api/Auth/ClaimsExtensions.cs
using System.Security.Claims;

namespace Elibrary.Api.Auth;

public static class ClaimsExtensions
{
    public static Guid? TryUserId(this ClaimsPrincipal user)
    {
        if (user?.Identity is not { IsAuthenticated: true }) return null;

        // Common places we might have stored the user id
        var val = user.FindFirstValue(ClaimTypes.NameIdentifier)
                  ?? user.FindFirstValue("sub")
                  ?? user.FindFirstValue("uid")
                  ?? user.FindFirstValue("id");

        return Guid.TryParse(val, out var g) ? g : null;
    }
}
