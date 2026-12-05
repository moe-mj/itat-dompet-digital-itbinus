namespace Backend.DTOs;

public class PaginationRequest
{
    public int Page { set; get; } = 1;
    public int PageSize { set; get; } = 20;
}

public class PagedResponse<T>
{
    public List<T> Items { set; get; } = [];
    public int Page { set; get; }
    public int PageSize { set; get; }
    public int TotalItems { set; get; }
    public int TotalPages { set; get; }
}
