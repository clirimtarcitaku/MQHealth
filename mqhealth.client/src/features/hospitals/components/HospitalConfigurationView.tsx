import type { HospitalDetail } from "../types/hospital.types";

import hospitalsStyles from "../styles/hospitals.module.css";
import usersStyles from "../../users/styles/users.module.css";
import { moduleClasses } from "../../../shared/utils/cx";

const cx = moduleClasses(hospitalsStyles, usersStyles);

interface HospitalConfigurationViewProps {
    hospital: HospitalDetail;
    onEdit: () => void;
}

function displayValue(
    value: string | number | boolean | null | undefined
) {
    if (typeof value === "boolean") {
        return value ? "Yes" : "No";
    }

    if (value === null || value === undefined || value === "") {
        return "-";
    }

    return value;
}

export default function HospitalConfigurationView({
    hospital,
    onEdit,
}: HospitalConfigurationViewProps) {
    const configuration = hospital.configuration;
    const canEditConfiguration = hospital.isActive;

    return (
        <div className={cx("configuration-view")}>
            <div className={cx("configuration-view-header")}>
                <div>
                    <h3>Hospital Configuration</h3>

                    <p>
                        Manage registration, visibility, facility, and policy settings.
                    </p>

                    {!canEditConfiguration && (
                        <p className={cx("configuration-warning")}>
                            Activate the hospital before editing configuration.
                        </p>
                    )}
                </div>

                <button
                    type="button"
                    className={cx("primary-button")}
                    onClick={onEdit}
                    disabled={!canEditConfiguration}
                    title={
                        canEditConfiguration
                            ? "Edit configuration"
                            : "Activate the hospital before editing configuration"
                    }
                >
                    Edit Configuration
                </button>
            </div>

            <div className={cx("configuration-section")}>
                <h4>Basic Information</h4>

                <div className={cx("configuration-grid")}>
                    <div>
                        <span>Name</span>
                        <strong>{hospital.name}</strong>
                    </div>

                    <div>
                        <span>Code</span>
                        <strong>{hospital.code}</strong>
                    </div>

                    <div>
                        <span>Address</span>
                        <strong>{displayValue(hospital.address)}</strong>
                    </div>

                    <div>
                        <span>City</span>
                        <strong>{displayValue(hospital.city)}</strong>
                    </div>

                    <div>
                        <span>Country</span>
                        <strong>{displayValue(hospital.country)}</strong>
                    </div>

                    <div>
                        <span>Phone</span>
                        <strong>{displayValue(hospital.phoneNumber)}</strong>
                    </div>

                    <div>
                        <span>Email</span>
                        <strong>{displayValue(hospital.email)}</strong>
                    </div>

                    <div>
                        <span>Active</span>
                        <strong>{displayValue(hospital.isActive)}</strong>
                    </div>
                </div>
            </div>

            {!configuration ? (
                <div className={cx("empty-state")}>
                    <h3>No configuration found</h3>

                    <p>
                        This hospital does not have configuration yet. Click
                        Edit Configuration to add it.
                    </p>
                </div>
            ) : (
                <>
                    <div className={cx("configuration-section")}>
                        <h4>Access Settings</h4>

                        <div className={cx("configuration-grid")}>
                            <div>
                                <span>Allow Self Registration</span>
                                <strong>
                                    {displayValue(configuration.allowSelfRegistration)}
                                </strong>
                            </div>

                            <div>
                                <span>Require Admin Approval</span>
                                <strong>
                                    {displayValue(configuration.requireAdminApproval)}
                                </strong>
                            </div>

                            <div>
                                <span>Publicly Visible</span>
                                <strong>
                                    {displayValue(configuration.isPubliclyVisible)}
                                </strong>
                            </div>

                            <div>
                                <span>Allow Doctor Selection Request</span>
                                <strong>
                                    {displayValue(
                                        configuration.allowPatientDoctorSelectionRequest
                                    )}
                                </strong>
                            </div>
                        </div>
                    </div>

                    <div className={cx("configuration-section")}>
                        <h4>Facility Details</h4>

                        <div className={cx("configuration-grid")}>
                            <div>
                                <span>Number of Rooms</span>
                                <strong>
                                    {displayValue(configuration.numberOfRooms)}
                                </strong>
                            </div>

                            <div>
                                <span>Number of Floors</span>
                                <strong>
                                    {displayValue(configuration.numberOfFloors)}
                                </strong>
                            </div>

                            <div>
                                <span>Bed Capacity</span>
                                <strong>
                                    {displayValue(configuration.bedCapacity)}
                                </strong>
                            </div>

                            <div>
                                <span>Facility Type</span>
                                <strong>
                                    {displayValue(configuration.facilityType)}
                                </strong>
                            </div>

                            <div>
                                <span>Working Hours</span>
                                <strong>
                                    {displayValue(configuration.workingHours)}
                                </strong>
                            </div>

                            <div>
                                <span>Emergency Contact</span>
                                <strong>
                                    {displayValue(
                                        configuration.emergencyContactNumber
                                    )}
                                </strong>
                            </div>
                        </div>
                    </div>

                    <div className={cx("configuration-section")}>
                        <h4>Branding and Links</h4>

                        <div className={cx("configuration-grid")}>
                            <div>
                                <span>Website URL</span>
                                <strong>
                                    {displayValue(configuration.websiteUrl)}
                                </strong>
                            </div>

                            <div>
                                <span>Logo URL</span>
                                <strong>
                                    {displayValue(configuration.logoUrl)}
                                </strong>
                            </div>

                            <div>
                                <span>Primary Color</span>
                                <strong>
                                    {displayValue(configuration.primaryColor)}
                                </strong>
                            </div>

                            <div>
                                <span>Secondary Color</span>
                                <strong>
                                    {displayValue(configuration.secondaryColor)}
                                </strong>
                            </div>

                            <div>
                                <span>Terms URL</span>
                                <strong>
                                    {displayValue(
                                        configuration.termsAndConditionsUrl
                                    )}
                                </strong>
                            </div>

                            <div>
                                <span>Privacy Policy URL</span>
                                <strong>
                                    {displayValue(configuration.privacyPolicyUrl)}
                                </strong>
                            </div>
                        </div>
                    </div>

                    <div className={cx("configuration-section")}>
                        <h4>Description</h4>

                        <p className={cx("configuration-description")}>
                            {displayValue(configuration.description)}
                        </p>
                    </div>
                </>
            )}
        </div>
    );
}