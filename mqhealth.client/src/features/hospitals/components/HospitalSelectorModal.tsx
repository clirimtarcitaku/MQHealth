import {
    useEffect,
    useRef,
    useState,
} from "react";
import type { HospitalLookup } from "../types/hospital.types";

import hospitalsStyles from "../styles/hospitals.module.css";
import usersStyles from "../../users/styles/users.module.css";
import { moduleClasses } from "../../../shared/utils/cx";

const cx = moduleClasses(hospitalsStyles, usersStyles);

interface HospitalSelectorModalProps {
    open: boolean;
    onClose: () => void;
    onSelectHospital: (hospital: HospitalLookup) => void;
    hospitals: HospitalLookup[];
    availableNames: string[];
    totalCount: number;
    loading?: boolean;
    searchTerm: string;
    onSearchChange: (term: string) => void;
    selectedName: string;
    onSelectedNameChange: (name: string) => void;
    onLoadMore: () => void;
    hasMore: boolean;
}

const SEARCH_DEBOUNCE_MS = 500;

export default function HospitalSelectorModal({
    open,
    onClose,
    onSelectHospital,
    hospitals,
    availableNames,
    loading = false,
    searchTerm,
    onSearchChange,
    selectedName,
    onSelectedNameChange,
    onLoadMore,
    hasMore,
}: HospitalSelectorModalProps) {
    const listContainerRef = useRef<HTMLDivElement>(null);

    const [localSearchTerm, setLocalSearchTerm] =
        useState(searchTerm);

    useEffect(() => {
        if (!open) {
            return;
        }

        const handler = window.setTimeout(() => {
            onSearchChange(localSearchTerm);
        }, SEARCH_DEBOUNCE_MS);

        return () => {
            window.clearTimeout(handler);
        };
    }, [
        open,
        localSearchTerm,
        onSearchChange,
    ]);

    useEffect(() => {
        const container = listContainerRef.current;

        if (!container) {
            return;
        }

        const handleScroll = () => {
            const {
                scrollTop,
                scrollHeight,
                clientHeight,
            } = container;

            const isNearBottom =
                scrollHeight - scrollTop - clientHeight < 50;

            if (isNearBottom && hasMore && !loading) {
                onLoadMore();
            }
        };

        container.addEventListener("scroll", handleScroll);

        return () => {
            container.removeEventListener("scroll", handleScroll);
        };
    }, [
        hasMore,
        loading,
        onLoadMore,
    ]);

    function resetModalState() {
        setLocalSearchTerm("");
        onSearchChange("");
        onSelectedNameChange("");
    }

    function handleClose() {
        resetModalState();
        onClose();
    }

    function handleSelectHospital(hospital: HospitalLookup) {
        onSelectHospital(hospital);
        resetModalState();
    }

    if (!open) {
        return null;
    }

    const filteredHospitals = hospitals;

    return (
        <div className={cx("modal-overlay")} onClick={handleClose}>
            <div
                className={cx("hospital-selector-modal")}
                onClick={(event) => event.stopPropagation()}
            >
                <div className={cx("modal-header")}>
                    <h3>Select a Hospital</h3>

                    <button
                        type="button"
                        className={cx("close-button")}
                        onClick={handleClose}
                        aria-label="Close modal"
                    >
                        ✕
                    </button>
                </div>

                <div className={cx("modal-body")}>
                    <div className={cx("search-section")}>
                        <div className={cx("filter-group")}>
                            <label className={cx("filter-label")}>
                                Filter by Hospital Name
                            </label>

                            <select
                                value={selectedName}
                                onChange={(event) =>
                                    onSelectedNameChange(
                                        event.target.value
                                    )
                                }
                                className={cx("filter-dropdown")}
                            >
                                <option value="">
                                    All Hospitals
                                </option>

                                {availableNames.map((name) => (
                                    <option
                                        key={name}
                                        value={name}
                                    >
                                        {name}
                                    </option>
                                ))}
                            </select>

                            <label className={cx("filter-label")}>
                                Search by Name or Code
                            </label>

                            <input
                                type="text"
                                placeholder="Type to search..."
                                value={localSearchTerm}
                                onChange={(event) =>
                                    setLocalSearchTerm(
                                        event.target.value
                                    )
                                }
                                className={cx("search-input")}
                                autoFocus
                            />
                        </div>
                    </div>

                    <div
                        className={cx("hospitals-list")}
                        ref={listContainerRef}
                    >
                        {hospitals.length === 0 && loading ? (
                            <div className={cx("loading-state")}>
                                Loading hospitals...
                            </div>
                        ) : filteredHospitals.length > 0 ? (
                            <>
                                {filteredHospitals.map((hospital) => (
                                    <div
                                        key={hospital.id}
                                        className={cx("hospital-item")}
                                        onClick={() =>
                                            handleSelectHospital(
                                                hospital
                                            )
                                        }
                                    >
                                        <div className={cx("hospital-info")}>
                                            <div className={cx("hospital-name")}>
                                                {hospital.name}
                                            </div>

                                            <div className={cx("hospital-details")}>
                                                {hospital.code && (
                                                    <span className={cx("hospital-code")}>
                                                        Code:{" "}
                                                        {hospital.code}
                                                    </span>
                                                )}

                                                {hospital.city && (
                                                    <span className={cx("hospital-city")}>
                                                        {hospital.city}
                                                    </span>
                                                )}

                                                {hospital.country && (
                                                    <span className={cx("hospital-country")}>
                                                        {hospital.country}
                                                    </span>
                                                )}
                                            </div>
                                        </div>

                                        <div className={cx("select-indicator")}>
                                            →
                                        </div>
                                    </div>
                                ))}

                                {loading && hasMore && (
                                    <div className={cx("loading-indicator")}>
                                        Loading more...
                                    </div>
                                )}
                            </>
                        ) : (
                            <div className={cx("empty-state")}>
                                No hospitals found. Try adjusting your
                                filters.
                            </div>
                        )}
                    </div>
                </div>

                <div className={cx("modal-footer")}>
                    <button
                        type="button"
                        className={cx("secondary-button")}
                        onClick={handleClose}
                    >
                        Cancel
                    </button>
                </div>
            </div>
        </div>
    );
}