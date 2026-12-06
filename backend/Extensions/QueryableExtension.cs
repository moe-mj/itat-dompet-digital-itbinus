using Backend.DTOs;
using Microsoft.EntityFrameworkCore;

namespace Backend.Extensions;

public static class QueryableExtensions
{
    public static async Task<PagedResponse<T>> ToPagedAsync<T>(
        this IQueryable<T> query,
        PaginationRequest request
    )
    {
        int page = Math.Clamp(request.Page, 1, 1_000_000);
        int pageSize = Math.Clamp(request.PageSize, 1, 100);

        int totalItems = await query.CountAsync();

        var items = await query.Skip((page - 1) * pageSize).Take(pageSize).ToListAsync();

        return new PagedResponse<T>
        {
            Items = items,
            Page = page,
            PageSize = pageSize,
            TotalItems = totalItems,
            TotalPages = (int)Math.Ceiling(totalItems / (double)pageSize),
        };
    }
}
