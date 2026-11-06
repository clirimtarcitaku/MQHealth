import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
    getDashboardPatients,
    getDashboardPatientsSummary,
} from "../services/dashboardService";
import type {
    DashboardPatient,
    DashboardPatientsSummary,
} from "../types/dashboard.types";
import { getHospitalLookups } from "../../hospitals/services/hospitalService";
import type { HospitalLookup } from "../../hospitals/types/hospital.types";
import DashboardKpiCards from "./DashboardKpiCards";
import DashboardPagination from "./DashboardPagination";
import DashboardHospitalChips from "./DashboardHospitalChips";

import dashboardStyles from "../styles/dashboard.module.css";
import { moduleClasses } from "../../../shared/utils/cx";

const cx = moduleClasses(dashboardStyles);

type SortDirection = "asc" | "desc";

interface DashboardPatientsTableProps {
    onToast: (message: string, type: "success" | "error") => void;
}

const PAGE_SIZE = 15;

function formatDob(value?: string) {
    if (!value) return "-";
    return new Date(value).toLocaleDateString();
}

export default function DashboardPatientsTable({
    onToast,
}: DashboardPatientsTableProps) {
    const navigate = useNavigate();

    const [items, setItems] = useState<DashboardPatient[]>([]);
    const [totalCount, setTotalCount] = useState(0);
    const [summary, setSummary] = useState<DashboardPatientsSummary | null>(null);
    const [hospitals, setHospitals] = useState<HospitalLookup[]>([]);
    const [loading, setLoading] = useState(true);

    const [pageIndex, setPageIndex] = useState(0);
    const [search, setSearch] = useState("");
    const [hospitalId, setHospitalId] = useState("");
    const [sortBy, setSortBy] = useState("name");
    const [sortDirection, setSortDirection] = useState<SortDirection>("asc");

    const searchTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
    const latestRequestId = useRef(0);

    const loadData = useCallback(
        async (
            pg: number,
            srch: string,
            hospital: string,
            sb: string,
            sd: SortDirection
        ) => {
            const requestId = latestRequestId.current + 1;
            latestRequestId.current = requestId;
            setLoading(true);

            const res = await getDashboardPatients({
                search: srch || undefined,
                hospitalId: hospital || undefined,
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
                onToast(res.message ?? "Failed to load patients.", "error");
            }

            setLoading(false);
        },
        [onToast]
    );

    useEffect(() => {
        loadData(pageIndex, search, hospitalId, sortBy, sortDirection);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [loadData, pageIndex, hospitalId, sortBy, sortDirection]);

    useEffect(() => {
        (async () => {
            const res = await getDashboardPatientsSummary();
            if (res.success && res.data) setSummary(res.data);
        })();

        (async () => {
            const res = await getHospitalLookups(undefined, 0, 200);
            setHospitals(res.hospitals ?? []);
        })();
    }, []);

    function handleSearchChange(value: string) {
        setSearch(value);
        setPageIndex(0);

        if (searchTimer.current) clearTimeout(searchTimer.current);
        searchTimer.current = setTimeout(() => {
            loadData(0, value, hospitalId, sortBy, sortDirection);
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
                        icon: "🧑‍🤝‍🧑",
                        label: "Total Patients",
                        value: summary?.totalPatients ?? "-",
                        tone: "blue",
                    },
                    {
                        icon: "✅",
                        label: "With Active Doctor",
                        value: summary?.patientsWithActiveDoctor ?? "-",
                        tone: "green",
                    },
                    {
                        icon: "🔗",
                        label: "Active Care Assignments",
                        value: summary?.totalActiveAssignments ?? "-",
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
                        placeholder="Search by name, MRN, or CSN…"
                        value={search}
                        onChange={(e) => handleSearchChange(e.target.value)}
                    />
                </div>

                <div className={cx("dash-filter-group")}>
                    <span className={cx("dash-filter-label")}>Hospital</span>
                    <select
                        className={cx("dash-select")}
                        value={hospitalId}
                        onChange={(e) => {
                            setHospitalId(e.target.value);
                            setPageIndex(0);
                        }}
                    >
                        <option value="">All Hospitals</option>
                        {hospitals.map((h) => (
                            <option key={h.id} value={h.id}>
                                {h.name}
                            </option>
                        ))}
                    </select>
                </div>
            </div>

            {loading && items.length === 0 ? (
                <div className={cx("dash-loading")}>Loading patients…</div>
            ) : items.length === 0 ? (
                <div className={cx("dash-empty")}>
                    <div className={cx("dash-empty-icon")}>🧑‍🤝‍🧑</div>
                    <p>No patients found</p>
                    <small>Try adjusting your search or filters.</small>
                </div>
            ) : (
                <>
                    <div className={cx("dash-table-wrap")} data-refreshing={loading || undefined}>
                        <table className={cx("dash-table")}>
                            <thead>
                                <tr>
                                    <th onClick={() => handleSort("name")}>
                                        Patient{sortIcon("name")}
                                    </th>
                                    <th onClick={() => handleSort("mrn")}>
                                        MRN{sortIcon("mrn")}
                                    </th>
                                    <th onClick={() => handleSort("dateofbirth")}>
                                        Date of Birth{sortIcon("dateofbirth")}
                                    </th>
                                    <th>Gender</th>
                                    <th onClick={() => handleSort("activedoctorcount")}>
                                        Active Doctors{sortIcon("activedoctorcount")}
                                    </th>
                                    <th>Assignment Hospitals</th>
                                    <th>Membership Hospitals</th>
                                </tr>
                            </thead>

                            <tbody>
                                {items.map((patient) => (
                                    <tr
                                        key={patient.id}
                                        className={cx("dash-clickable-row")}
                                        onClick={() =>
                                            navigate(`/admin/dashboard/patients/${patient.id}`)
                                        }
                                    >
                                        <td>
                                            <div className={cx("dash-person-cell")}>
                                                <span className={cx("dash-person-name")}>
                                                    {patient.fullName}
                                                </span>
                                                {patient.email && (
                                                    <span className={cx("dash-person-sub")}>
                                                        {patient.email}
                                                    </span>
                                                )}
                                            </div>
                                        </td>
                                        <td>{patient.mrn ?? "-"}</td>
                                        <td>{formatDob(patient.dateOfBirth)}</td>
                                        <td>{patient.gender ?? "-"}</td>
                                        <td>
                                            <span className={cx("dash-count-primary")}>
                                                {patient.activeDoctorCount}
                                            </span>
                                        </td>
                                        <td>
                                            <DashboardHospitalChips
                                                hospitals={patient.assignmentHospitals}
                                            />
                                        </td>
                                        <td>
                                            <DashboardHospitalChips
                                                hospitals={patient.membershipHospitals}
                                            />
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
