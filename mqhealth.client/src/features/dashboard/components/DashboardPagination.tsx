interface DashboardPaginationProps {
    pageIndex: number;
    totalPages: number;
    totalCount: number;
    pageSize: number;
    onPageChange: (pageIndex: number) => void;
}

export default function DashboardPagination({
    pageIndex,
    totalPages,
    totalCount,
    pageSize,
    onPageChange,
}: DashboardPaginationProps) {
    return (
        <div className="dash-pagination">
            <span className="dash-pagination-info">
                Showing {pageIndex * pageSize + 1}–
                {Math.min((pageIndex + 1) * pageSize, totalCount)} of {totalCount}
            </span>

            <div className="dash-pagination-btns">
                <button
                    type="button"
                    className="dash-page-btn"
                    disabled={pageIndex === 0}
                    onClick={() => onPageChange(pageIndex - 1)}
                >
                    ← Prev
                </button>

                {Array.from({ length: Math.min(totalPages, 7) }, (_, i) => {
                    const pg = Math.max(0, Math.min(pageIndex - 3, totalPages - 7)) + i;

                    return (
                        <button
                            key={pg}
                            type="button"
                            className={`dash-page-btn${pg === pageIndex ? " active" : ""}`}
                            onClick={() => onPageChange(pg)}
                        >
                            {pg + 1}
                        </button>
                    );
                })}

                <button
                    type="button"
                    className="dash-page-btn"
                    disabled={pageIndex >= totalPages - 1}
                    onClick={() => onPageChange(pageIndex + 1)}
                >
                    Next →
                </button>
            </div>
        </div>
    );
}
