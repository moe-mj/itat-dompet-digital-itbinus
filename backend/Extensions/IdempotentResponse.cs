using Backend.DTOs;
using Microsoft.AspNetCore.Mvc;

namespace Backend.Extensions;

public static class IdempotentResponseExtensions
{
    public static ContentResult ToContentResult(this IdempotentResponse response)
    {
        return new ContentResult
        {
            StatusCode = response.StatusCode,
            Content = response.Body,
            ContentType = "application/json",
        };
    }
}
