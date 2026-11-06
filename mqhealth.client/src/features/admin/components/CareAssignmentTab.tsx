import { useCallback, useEffect, useRef, useState } from 'react';
import Toast from '../../../shared/components/Toast';
import {
    createCareAssignment,
    endCareAssignment,
    getCareAssignments,
    getDoctorsForAssignment,
    getPatientsForAssignment,
} from '../services/careAssignmentService';
import type {
    AssignablePersonDto,
    CareAssignmentDto,
    PaginatedCareAssignmentsDto,
} from '../types/careAssignment.types';
import { getHospitalLookups } from '../../hospitals/services/hospitalService';
import type { HospitalLookup } from '../../hospitals/types/hospital.types';
import careAssignmentStyles from "../styles/care-assignment.module.css";
import { moduleClasses } from "../../../shared/utils/cx";

const cx = moduleClasses(careAssignmentStyles);

// ---- Types ----------------------------------------------------------------

interface FormState {
    doctorProfileId: string;
    patientProfileId: string;
    hospitalId: string;
    notes: string;
}

interface ToastState {
    message: string;
    type: 'success' | 'error';
}

// ---- Helpers --------------------------------------------------------------

function formatDate(iso: string | undefined): string {
    if (!iso) return '-';
    return new Date(iso).toLocaleDateString(undefined, {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
    });
}

const PAGE_SIZE = 15;

// ---- Component ------------------------------------------------------------

export default function CareAssignmentTab() {
    // List state
    const [data, setData] = useState<PaginatedCareAssignmentsDto | null>(null);
    const [loading, setLoading] = useState(true);
    const [pageIndex, setPageIndex] = useState(0);
    const [search, setSearch] = useState('');
    const [filterStatus, setFilterStatus] = useState<'Active' | 'Ended' | ''>('');
    const [sortBy, setSortBy] = useState('assignedAt');
    const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('desc');
    const searchTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

    // Modal state
    const [modalOpen, setModalOpen] = useState(false);
    const [creating, setCreating] = useState(false);
    const [modalError, setModalError] = useState('');
    const [form, setForm] = useState<FormState>({
        doctorProfileId: '',
        patientProfileId: '',
        hospitalId: '',
        notes: '',
    });

    // Dropdown data
    const [doctors, setDoctors] = useState<AssignablePersonDto[]>([]);
    const [patients, setPatients] = useState<AssignablePersonDto[]>([]);
    const [hospitals, setHospitals] = useState<HospitalLookup[]>([]);
    const [loadingPeople, setLoadingPeople] = useState(false);

    // Toast
    const [toast, setToast] = useState<ToastState | null>(null);

    // ---- Load assignments -------------------------------------------------

    const loadData = useCallback(async (pg: number, srch: string, status: string, sb: string, sd: string) => {
        setLoading(true);
        const res = await getCareAssignments({
            search: srch || undefined,
            status: status || undefined,
            sortBy: sb,
            sortDirection: sd,
            pageIndex: pg,
            pageSize: PAGE_SIZE,
        });
        if (res.success && res.data) {
            setData(res.data);
        }
        setLoading(false);
    }, []);

    useEffect(() => {
        loadData(pageIndex, search, filterStatus, sortBy, sortDirection);
    }, [loadData, pageIndex, filterStatus, sortBy, sortDirection]);

    // Debounce search input
    function handleSearchChange(value: string) {
        setSearch(value);
        setPageIndex(0);
        if (searchTimer.current) clearTimeout(searchTimer.current);
        searchTimer.current = setTimeout(() => {
            loadData(0, value, filterStatus, sortBy, sortDirection);
        }, 380);
    }

    function handleSort(column: string) {
        if (sortBy === column) {
            setSortDirection((d) => (d === 'asc' ? 'desc' : 'asc'));
        } else {
            setSortBy(column);
            setSortDirection('desc');
        }
        setPageIndex(0);
    }

    function sortIcon(column: string) {
        if (sortBy !== column) return <span style={{ opacity: 0.3, marginLeft: 4 }}>↕</span>;
        return <span style={{ marginLeft: 4 }}>{sortDirection === 'asc' ? '↑' : '↓'}</span>;
    }

    // ---- Hospital-first dropdown loading ---------------------------------

    async function loadHospitals() {
        const hpRes = await getHospitalLookups(undefined, 0, 200);
        setHospitals(hpRes.hospitals ?? []);
    }

    async function loadDoctorsAndPatients(hospitalId: string) {
        if (!hospitalId) {
            setDoctors([]);
            setPatients([]);
            return;
        }
        setLoadingPeople(true);
        const [drRes, ptRes] = await Promise.all([
            getDoctorsForAssignment(hospitalId),
            getPatientsForAssignment(hospitalId),
        ]);
        if (drRes.success && drRes.data) setDoctors(drRes.data);
        else setDoctors([]);
        if (ptRes.success && ptRes.data) setPatients(ptRes.data);
        else setPatients([]);
        setLoadingPeople(false);
    }

    // ---- Modal open / close -----------------------------------------------

    function openModal() {
        setForm({ doctorProfileId: '', patientProfileId: '', hospitalId: '', notes: '' });
        setDoctors([]);
        setPatients([]);
        setModalError('');
        loadHospitals();
        setModalOpen(true);
    }

    function closeModal() {
        setModalOpen(false);
    }

    // When hospital changes in the form - reload doctors/patients
    async function handleHospitalChange(hospitalId: string) {
        setForm(f => ({ ...f, hospitalId, doctorProfileId: '', patientProfileId: '' }));
        await loadDoctorsAndPatients(hospitalId);
    }

    // ---- Create assignment ------------------------------------------------

    async function handleCreate() {
        if (!form.hospitalId) {
            setModalError('Please select a hospital first.');
            return;
        }
        if (!form.doctorProfileId || !form.patientProfileId) {
            setModalError('Please select both a doctor and a patient.');
            return;
        }
        setCreating(true);
        setModalError('');
        const res = await createCareAssignment({
            doctorProfileId: form.doctorProfileId,
            patientProfileId: form.patientProfileId,
            hospitalId: form.hospitalId,
            notes: form.notes || undefined,
        });
        setCreating(false);
        if (res.success) {
            setModalOpen(false);
            setToast({ message: 'Patient successfully assigned to doctor.', type: 'success' });
            loadData(pageIndex, search, filterStatus, sortBy, sortDirection);
        } else {
            setModalError(res.message ?? 'Failed to create assignment.');
        }
    }

    // ---- End assignment ---------------------------------------------------

    async function handleEnd(id: string) {
        const res = await endCareAssignment(id);
        if (res.success) {
            setToast({ message: 'Assignment ended.', type: 'success' });
            loadData(pageIndex, search, filterStatus, sortBy, sortDirection);
        } else {
            setToast({ message: res.message ?? 'Failed to end assignment.', type: 'error' });
        }
    }

    // ---- Derived stats ---------------------------------------------------

    const totalCount = data?.totalCount ?? 0;
    const activeCount = (data?.items ?? []).filter(x => x.status === 'Active').length;
    const totalPages = data ? Math.ceil(data.totalCount / PAGE_SIZE) : 0;

    // ---- Render ----------------------------------------------------------

    return (
        <div className={cx("ca-root")}>
            {/* Stats bar */}
            <div className={cx("ca-stats")}>
                <div className={cx("ca-stat-card")}>
                    <div className={cx("ca-stat-icon green")}>🔗</div>
                    <div className={cx("ca-stat-body")}>
                        <p>{data?.totalCount ?? '-'}</p>
                        <small>Total Assignments</small>
                    </div>
                </div>
                <div className={cx("ca-stat-card")}>
                    <div className={cx("ca-stat-icon blue")}>✅</div>
                    <div className={cx("ca-stat-body")}>
                        <p>{activeCount}</p>
                        <small>Active on This Page</small>
                    </div>
                </div>
            </div>

            {/* Controls */}
            <div className={cx("ca-controls")}>
                <div className={cx("ca-search-wrap")}>
                    <span className={cx("ca-search-icon")}>🔍</span>
                    <input
                        type="text"
                        className={cx("ca-search")}
                        placeholder="Search by doctor, patient, or hospital…"
                        value={search}
                        onChange={e => handleSearchChange(e.target.value)}
                    />
                </div>

                <div className={cx("ca-filter-group")}>
                    <span className={cx("ca-filter-label")}>Status</span>
                    <select
                        className={cx("ca-select")}
                        value={filterStatus}
                        onChange={e => {
                            setFilterStatus(e.target.value as 'Active' | 'Ended' | '');
                            setPageIndex(0);
                        }}
                    >
                        <option value="">All Statuses</option>
                        <option value="Active">Active</option>
                        <option value="Ended">Ended</option>
                    </select>
                </div>

                <button type="button" className={cx("ca-btn ca-btn-primary")} onClick={openModal}>
                    <span>＋</span> Assign Patient
                </button>
            </div>

            {/* Table */}
            {loading && !data?.items.length ? (
                <div className={cx("ca-loading")}>Loading assignments…</div>
            ) : !data?.items.length ? (
                <div className={cx("ca-empty")}>
                    <div className={cx("ca-empty-icon")}>🩺</div>
                    <p>No assignments found</p>
                    <small>Try adjusting your filters or assign a new patient above.</small>
                </div>
            ) : (
                <>
                    <div className={cx("ca-table-wrap")} data-refreshing={loading || undefined}>
                        <table className={cx("ca-table")}>
                            <thead>
                                <tr>
                                    <th onClick={() => handleSort('doctor')} style={{ cursor: 'pointer' }}>
                                        Doctor{sortIcon('doctor')}
                                    </th>
                                    <th onClick={() => handleSort('patient')} style={{ cursor: 'pointer' }}>
                                        Patient{sortIcon('patient')}
                                    </th>
                                    <th onClick={() => handleSort('hospital')} style={{ cursor: 'pointer' }}>
                                        Hospital{sortIcon('hospital')}
                                    </th>
                                    <th onClick={() => handleSort('status')} style={{ cursor: 'pointer' }}>
                                        Status{sortIcon('status')}
                                    </th>
                                    <th onClick={() => handleSort('assignedAt')} style={{ cursor: 'pointer' }}>
                                        Assigned{sortIcon('assignedAt')}
                                    </th>
                                    <th onClick={() => handleSort('endedAt')} style={{ cursor: 'pointer' }}>
                                        Ended{sortIcon('endedAt')}
                                    </th>
                                    <th>Assigned By</th>
                                    <th></th>
                                </tr>
                            </thead>
                            <tbody>
                                {data.items.map(row => (
                                    <AssignmentRow
                                        key={row.id}
                                        row={row}
                                        onEnd={handleEnd}
                                    />
                                ))}
                            </tbody>
                        </table>
                    </div>

                    {totalPages > 1 && (
                        <div className={cx("ca-pagination")}>
                            <span className={cx("ca-pagination-info")}>
                                Showing {pageIndex * PAGE_SIZE + 1}–
                                {Math.min((pageIndex + 1) * PAGE_SIZE, totalCount)} of {totalCount}
                            </span>
                            <div className={cx("ca-pagination-btns")}>
                                <button
                                    type="button"
                                    className={cx("ca-page-btn")}
                                    disabled={pageIndex === 0}
                                    onClick={() => setPageIndex(p => p - 1)}
                                >
                                    ← Prev
                                </button>
                                {Array.from({ length: Math.min(totalPages, 7) }, (_, i) => {
                                    const pg = Math.max(0, Math.min(pageIndex - 3, totalPages - 7)) + i;
                                    return (
                                        <button
                                            key={pg}
                                            type="button"
                                            className={cx(`ca-page-btn${pg === pageIndex ? ' active' : ''}`)}
                                            onClick={() => setPageIndex(pg)}
                                        >
                                            {pg + 1}
                                        </button>
                                    );
                                })}
                                <button
                                    type="button"
                                    className={cx("ca-page-btn")}
                                    disabled={pageIndex >= totalPages - 1}
                                    onClick={() => setPageIndex(p => p + 1)}
                                >
                                    Next →
                                </button>
                            </div>
                        </div>
                    )}
                </>
            )}

            {/* Create assignment modal */}
            {modalOpen && (
                <div className={cx("ca-modal-backdrop")} onClick={closeModal}>
                    <div className={cx("ca-modal")} onClick={e => e.stopPropagation()}>
                        <div className={cx("ca-modal-header")}>
                            <div className={cx("ca-modal-title")}>
                                <div className={cx("ca-modal-icon")}>🔗</div>
                                <div>
                                    <h3>Assign Patient to Doctor</h3>
                                    <p>Create a new care assignment</p>
                                </div>
                            </div>
                            <button type="button" className={cx("ca-modal-close")} onClick={closeModal}>✕</button>
                        </div>

                        <div className={cx("ca-modal-body")}>
                            {modalError && <div className={cx("ca-error-msg")}>{modalError}</div>}

                            <div className={cx("ca-field")}>
                                <label>Hospital</label>
                                <select
                                    className={cx("ca-select")}
                                    value={form.hospitalId}
                                    onChange={e => handleHospitalChange(e.target.value)}
                                >
                                    <option value="">Select a hospital…</option>
                                    {hospitals.map(h => (
                                        <option key={h.id} value={h.id}>
                                            {h.name}{h.city ? ` - ${h.city}` : ''}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div className={cx("ca-field")}>
                                <label>Doctor</label>
                                <select
                                    className={cx("ca-select")}
                                    value={form.doctorProfileId}
                                    disabled={loadingPeople}
                                    onChange={e => setForm(f => ({ ...f, doctorProfileId: e.target.value }))}
                                >
                                    <option value="">Select a doctor…</option>
                                    {doctors.map(d => (
                                        <option key={d.profileId} value={d.profileId}>
                                            {d.fullName}{d.extra ? ` - ${d.extra}` : ''}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div className={cx("ca-field")}>
                                <label>Patient</label>
                                <select
                                    className={cx("ca-select")}
                                    value={form.patientProfileId}
                                    disabled={loadingPeople}
                                    onChange={e => setForm(f => ({ ...f, patientProfileId: e.target.value }))}
                                >
                                    <option value="">Select a patient…</option>
                                    {patients.map(p => (
                                        <option key={p.profileId} value={p.profileId}>
                                            {p.fullName}{p.extra ? ` (MRN: ${p.extra})` : ''}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div className={cx("ca-field")}>
                                <label>Notes <span style={{ fontWeight: 400, color: 'var(--subtle)' }}>(optional)</span></label>
                                <textarea
                                    placeholder="Any notes about this assignment…"
                                    value={form.notes}
                                    onChange={e => setForm(f => ({ ...f, notes: e.target.value }))}
                                    maxLength={1000}
                                />
                            </div>
                        </div>

                        <div className={cx("ca-modal-footer")}>
                            <button type="button" className={cx("ca-btn ca-btn-ghost")} onClick={closeModal}>
                                Cancel
                            </button>
                            <button
                                type="button"
                                className={cx("ca-btn ca-btn-primary")}
                                onClick={handleCreate}
                                disabled={creating}
                            >
                                {creating ? 'Assigning…' : 'Assign Patient'}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Toast */}
            {toast && (
                <Toast
                    message={toast.message}
                    type={toast.type}
                    onClose={() => setToast(null)}
                />
            )}
        </div>
    );
}

// ---- Row sub-component ---------------------------------------------------

interface AssignmentRowProps {
    row: CareAssignmentDto;
    onEnd: (id: string) => void;
}

function AssignmentRow({ row, onEnd }: AssignmentRowProps) {
    const [confirming, setConfirming] = useState(false);

    return (
        <tr>
            <td>
                <div className={cx("ca-person-cell")}>
                    <span className={cx("ca-person-name")}>{row.doctorFullName}</span>
                    {row.doctorSpecialty && (
                        <span className={cx("ca-person-sub")}>{row.doctorSpecialty}</span>
                    )}
                </div>
            </td>
            <td>
                <div className={cx("ca-person-cell")}>
                    <span className={cx("ca-person-name")}>{row.patientFullName}</span>
                    {row.patientMrn && (
                        <span className={cx("ca-person-sub")}>MRN: {row.patientMrn}</span>
                    )}
                </div>
            </td>
            <td>{row.hospitalName}</td>
            <td>
                <span className={cx(`ca-badge ${row.status === 'Active' ? 'ca-badge-active' : 'ca-badge-ended'}`)}>
                    <span className={cx("ca-badge-dot")} />
                    {row.status}
                </span>
            </td>
            <td>{formatDate(row.assignedAt)}</td>
            <td>{formatDate(row.endedAt)}</td>
            <td>{row.assignedByFullName ?? '-'}</td>
            <td>
                {row.status === 'Active' && (
                    confirming ? (
                        <span style={{ display: 'flex', gap: 6 }}>
                            <button
                                type="button"
                                className={cx("ca-action-btn")}
                                onClick={() => { setConfirming(false); onEnd(row.id); }}
                            >
                                Confirm
                            </button>
                            <button
                                type="button"
                                className={cx("ca-page-btn")}
                                style={{ fontSize: 12 }}
                                onClick={() => setConfirming(false)}
                            >
                                Cancel
                            </button>
                        </span>
                    ) : (
                        <button
                            type="button"
                            className={cx("ca-action-btn")}
                            onClick={() => setConfirming(true)}
                        >
                            End
                        </button>
                    )
                )}
            </td>
        </tr>
    );
}
