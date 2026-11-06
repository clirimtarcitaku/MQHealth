import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
    getDashboardHospitals,
    getDashboardHospitalsSummary,
} from "../services/dashboardService";
import type {
    DashboardHospital,
    DashboardHospitalsSummary,
} from "../types/dashboard.types";
import DashboardKpiCards from "./DashboardKpiCards";
import DashboardPagination from "./DashboardPagination";

import dashboardStyles from "../styles/dashboard.module.css";
import { moduleClasses } from "../../../shared/utils/cx";

const cx = moduleClasses(dashboardStyles);

type SortDirection = "asc" | "desc";
type StatusFilter = "" | "true" | "false";

interface DashboardHospitalsTableProps {
    onToast: (message: string, type: "success" | "error") => void;
}

const PAGE_SIZE = 15;

export default function DashboardHospitalsTable({
    onToast,
}: DashboardHospitalsTableProps) {
    const navigate = useNavigate();

    const [items, setItems] = useState<DashboardHospital[]>([]);
    const [totalCount, setTotalCount] = useState(0);
    const [summary, setSummary] = useState<DashboardHospitalsSummary | null>(null);
    const [loading, setLoading] = useState(true);

    const [pageIndex, setPageIndex] = useState(0);
    const [search, setSearch] = useState("");
    const [status, setStatus] = useState<StatusFilter>("");
    const [sortBy, setSortBy] = useState("name");
    const [sortDirection, setSortDirection] = useState<SortDirection>("asc");

    const searchTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
    const latestRequestId = useRef(0);

    const loadData = useCallback(
        async (
            pg: number,
            srch: string,
            statusFilter: StatusFilter,
            sb: string,
            sd: SortDirection
        ) => {
            const requestId = latestRequestId.current + 1;
            latestRequestId.current = requestId;
            setLoading(true);

            const res = await getDashboardHospitals({
                search: srch || undefined,
                isActive: statusFilter === "" ? undefined : statusFilter === "true",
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
                onToast(res.message ?? "Failed to load hospitals.", "error");
            }

            setLoading(false);
        },
        [onToast]
    );

    useEffect(() => {
        loadData(pageIndex, search, status, sortBy, sortDirection);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [loadData, pageIndex, status, sortBy, sortDirection]);

    useEffect(() => {
        (async () => {
            const res = await getDashboardHospitalsSummary();
            if (res.success && res.data) setSummary(res.data);
        })();
    }, []);

    function handleSearchChange(value: string) {
        setSearch(value);
        setPageIndex(0);

        if (searchTimer.current) clearTimeout(searchTimer.current);
        searchTimer.current = setTimeout(() => {
            loadData(0, value, status, sortBy, sortDirection);
        }, 380);
    }

    function handleSort(column: string) {
        if (sortBy === column) {
            setSortDirection((d) => (d === "asc" ? "desc" : "asc"));
        } else {
            setSortBy(column);
            setSortDirection("asc");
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
            <DashboardKpiCards
                cards={[
                    {
                        icon: "🏥",
                        label: "Total Hospitals",
                        value: summary?.totalHospitals ?? "-",
                        tone: "blue",
                    },
                    {
                        icon: "✅",
                        label: "Active Hospitals",
                        value: summary?.activeHospitals ?? "-",
                        tone: "green",
                    },
                    {
                        icon: "🛏️",
                        label: "Total Rooms",
                        value: summary?.totalRooms ?? "-",
                        tone: "slate",
                    },
                    {
                        icon: "🔗",
                        label: "Active Care Assignments",
                        value: summary?.totalActiveCareAssignments ?? "-",
                        tone: "amber",
                    },
                ]}
            />

            <div className={cx("dash-controls")}>
                <div className={cx("dash-search-wrap")}>
                    <span className={cx("dash-search-icon")}>🔍</span>
                    <input
                        type="text"
                        className={cx("dash-search")}
                        placeholder="Search by name, code, city, or country…"
                        value={search}
                        onChange={(e) => handleSearchChange(e.target.value)}
                    />
                </div>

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
                        <option value="true">Active</option>
                        <option value="false">Inactive</option>
                    </select>
                </div>
            </div>

            {loading && items.length === 0 ? (
                <div className={cx("dash-loading")}>Loading hospitals…</div>
            ) : items.length === 0 ? (
                <div className={cx("dash-empty")}>
                    <div className={cx("dash-empty-icon")}>🏥</div>
                    <p>No hospitals found</p>
                    <small>Try adjusting your search or filters.</small>
                </div>
            ) : (
                <>
                    <div className={cx("dash-table-wrap")} data-refreshing={loading || undefined}>
                        <table className={cx("dash-table")}>
                            <thead>
                                <tr>
                                    <th onClick={() => handleSort("name")}>
                                        Name{sortIcon("name")}
                                    </th>
                                    <th onClick={() => handleSort("code")}>
                                        Code{sortIcon("code")}
                                    </th>
                                    <th onClick={() => handleSort("city")}>
                                        Location{sortIcon("city")}
                                    </th>
                                    <th onClick={() => handleSort("isactive")}>
                                        Status{sortIcon("isactive")}
                                    </th>
                                    <th onClick={() => handleSort("roomcount")}>
                                        Rooms{sortIcon("roomcount")}
                                    </th>
                                    <th onClick={() => handleSort("activedoctorcount")}>
                                        Doctors{sortIcon("activedoctorcount")}
                                    </th>
                                    <th onClick={() => handleSort("activepatientcount")}>
                                        Patients{sortIcon("activepatientcount")}
                                    </th>
                                    <th></th>
                                </tr>
                            </thead>

                            <tbody>
                                {items.map((hospital) => (
                                    <tr key={hospital.id}>
                                        <td>
                                            <strong>{hospital.name}</strong>
                                        </td>
                                        <td>{hospital.code}</td>
                                        <td>
                                            {[hospital.city, hospital.country]
                                                .filter(Boolean)
                                                .join(", ") || "-"}
                                        </td>
                                        <td>
                                            <span
                                                className={cx(`dash-badge ${hospital.isActive ? "dash-badge-active" : "dash-badge-ended"}`)}
                                            >
                                                <span className={cx("dash-badge-dot")} />
                                                {hospital.isActive ? "Active" : "Inactive"}
                                            </span>
                                        </td>
                                        <td>{hospital.roomCount}</td>
                                        <td>
                                            <div className={cx("dash-count-cell")}>
                                                <span className={cx("dash-count-primary")}>
                                                    {hospital.activeDoctorCount} active
                                                </span>
                                                <span className={cx("dash-count-sub")}>
                                                    {hospital.memberDoctorCount} members
                                                </span>
                                            </div>
                                        </td>
                                        <td>
                                            <div className={cx("dash-count-cell")}>
                                                <span className={cx("dash-count-primary")}>
                                                    {hospital.activePatientCount} active
                                                </span>
                                                <span className={cx("dash-count-sub")}>
                                                    {hospital.memberPatientCount} members
                                                </span>
                                            </div>
                                        </td>
                                        <td>
                                            <button
                                                type="button"
                                                className={cx("dash-action-btn")}
                                                disabled={!hospital.isActive}
                                                title={
                                                    !hospital.isActive
                                                        ? "Activate the hospital before opening configuration"
                                                        : "Go to configurations"
                                                }
                                                onClick={() =>
                                                    navigate(
                                                        `/admin/hospitals/${hospital.id}/configuration`
                                                    )
                                                }
                                            >
                                                Go to configurations
                                            </button>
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
