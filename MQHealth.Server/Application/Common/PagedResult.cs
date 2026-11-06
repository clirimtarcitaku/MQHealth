namespace MQHealth.Server.Application.Common;

/// <summary>
/// One page of a list endpoint. Every paginated endpoint returns this shape.
/// </summary>
public class PagedResult<T>
{
    public List<T> Items { get; set; } = [];
    public int TotalCount { get; set; }
    public int PageIndex { get; set; }
    public int PageSize { get; set; }

    public bool HasNextPage => (PageIndex + 1) * PageSize < TotalCount;
    public bool HasPreviousPage => PageIndex > 0;
}
