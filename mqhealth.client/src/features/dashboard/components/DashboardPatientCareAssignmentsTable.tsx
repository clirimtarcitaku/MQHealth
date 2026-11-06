import { useCallback, useEffect, useRef, useState } from "react";
import { getCareAssignments } from "../../admin/services/careAssignmentService";
import type { CareAssignmentDto } from "../../admin/types/careAssignment.types";
import DashboardPagination from "./DashboardPagination";

import dashboardStyles from "../styles/dashboard.module.css";
import { moduleClasses } from "../../../shared/utils/cx";

const cx = moduleClasses(dashboardStyles);

type SortDirection = "asc" | "desc";
type StatusFilter = "" | "Active" | "Ended";

interface DashboardPatientCareAssignmentsTableProps {
    patientProfileId: string;
    onToast: (message: string, type: "success" | "error") => void;
}

const PAGE_SIZE = 10;

function formatDate(iso?: string) {
    if (!iso) return "-";
    return new Date(iso).toLocaleDateString(undefined, {
        year: "numeric",
        month: "short",
        day: "numeric",
    });
}

export default function DashboardPatientCareAssignmentsTable({
    patientProfileId,
    onToast,
}: DashboardPatientCareAssignmentsTableProps) {
    const [items, setItems] = useState<CareAssignmentDto[]>([]);
    const [totalCount, setTotalCount] = useState(0);
    const [loading, setLoading] = useState(true);

    const [pageIndex, setPageIndex] = useState(0);
    const [status, setStatus] = useState<StatusFilter>("");
    const [sortBy, setSortBy] = useState("assignedAt");
    const [sortDirection, setSortDirection] = useState<SortDirection>("desc");

    const latestRequestId = useRef(0);

    const loadData = useCallback(
        async (pg: number, statusFilter: StatusFilter, sb: string, sd: SortDirection) => {
            const requestId = latestRequestId.current + 1;
            latestRequestId.current = requestId;
            setLoading(true);

            const res = await getCareAssignments({
                patientProfileId,
                status: statusFilter || undefined,
                sortBy: sb,
                sortDirection: sd,
                pageIndex: pg,
                pageSize: PAGE_SIZE,
            });

            if (latestRequestId.current !== requestId) return;

            if (res.success && res.data) {
                setItems(res.data.items);
                setTotalCount(res.data.totalCount);
            } else {
                onToast(res.message ?? "Failed to load care assignments.", "error");
            }

            setLoading(false);
        },
        [patientProfileId, onToast]
    );

    useEffect(() => {
        loadData(pageIndex, status, sortBy, sortDirection);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [loadData, pageIndex, status, sortBy, sortDirection]);

    function handleSort(column: string) {
        if (sortBy === column) {
            setSortDirection((d) => (d === "asc" ? "desc" : "asc"));
        } else {
            setSortBy(column);
            setSortDirection("desc");
        }
        setPageIndex(0);
    }

    function sortIcon(column: string) {
        if (sortBy !== column) {
            return <span style={{ opacity: 0.3, marginLeft: 4 }}>↕</span>;
        }
        return (
            <span style={{ marginLeft: 4 }}>
                {sortDirection === "asc" ? "↑" : "↓"}
            </span>
        );
    }

    const totalPages = Math.ceil(totalCount / PAGE_SIZE);

    return (
        <div className={cx("dash-panel")}>
            <div className={cx("dash-controls")}>
                <div className={cx("dash-filter-group")}>
                    <span className={cx("dash-filter-label")}>Status</span>
                    <select
                        className={cx("dash-select")}
                        value={status}
                        onChange={(e) => {
                            setStatus(e.target.value as StatusFilter);
                            setPageIndex(0);
                        }}
                    >
                        <option value="">All Statuses</option>
                        <option value="Active">Active</option>
                        <option value="Ended">Ended</option>
                    </select>
                </div>
            </div>

            {loading && items.length === 0 ? (
                <div className={cx("dash-loading")}>Loading care assignments…</div>
            ) : items.length === 0 ? (
                <div className={cx("dash-empty")}>
                    <div className={cx("dash-empty-icon")}>🩺</div>
                    <p>No care assignments found</p>
                    <small>This patient has no recorded care assignments.</small>
                </div>
            ) : (
                <>
                    <div className={cx("dash-table-wrap")} data-refreshing={loading || undefined}>
                        <table className={cx("dash-table")}>
                            <thead>
                                <tr>
                                    <th onClick={() => handleSort("doctor")}>
                                        Doctor{sortIcon("doctor")}
                                    </th>
                                    <th onClick={() => handleSort("hospital")}>
                                        Hospital{sortIcon("hospital")}
                                    </th>
                                    <th onClick={() => handleSort("status")}>
                                        Status{sortIcon("status")}
                                    </th>
                                    <th onClick={() => handleSort("assignedAt")}>
                                        Assigned{sortIcon("assignedAt")}
                                    </th>
                                    <th onClick={() => handleSort("endedAt")}>
                                        Ended{sortIcon("endedAt")}
                                    </th>
                                    <th>Notes</th>
                                </tr>
                            </thead>

                            <tbody>
                                {items.map((row) => (
                                    <tr key={row.id}>
                                        <td>
                                            <div className={cx("dash-person-cell")}>
                                                <span className={cx("dash-person-name")}>
                                                    {row.doctorFullName}
                                                </span>
                                                {row.doctorSpecialty && (
                                                    <span className={cx("dash-person-sub")}>
                                                        {row.doctorSpecialty}
                                                    </span>
                                                )}
                                            </div>
                                        </td>
                                        <td>{row.hospitalName}</td>
                                        <td>
                                            <span
                                                className={cx(`dash-badge ${row.status === "Active" ? "dash-badge-active" : "dash-badge-ended"}`)}
                                            >
                                                <span className={cx("dash-badge-dot")} />
                                                {row.status}
                                            </span>
                                        </td>
                                        <td>{formatDate(row.assignedAt)}</td>
                                        <td>{formatDate(row.endedAt)}</td>
                                        <td className={cx("dash-notes-cell")}>
                                            {row.notes ?? "-"}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>

                    {totalPages > 1 && (
                        <DashboardPagination
                            pageIndex={pageIndex}
                            totalPages={totalPages}
                            totalCount={totalCount}
                            pageSize={PAGE_SIZE}
                            onPageChange={setPageIndex}
                        />
                    )}
                </>
            )}
        </div>
    );
}
