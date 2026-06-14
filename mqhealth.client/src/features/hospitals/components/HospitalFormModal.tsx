import { useState } from "react";
import type { FormEvent } from "react";
import {
    createHospital,
    updateHospital,
} from "../services/hospitalService";
import type {
    CreateHospitalRequest,
    HospitalConfigurationRequest,
    HospitalDetail,
    UpdateHospitalRequest,
} from "../types/hospital.types";

type HospitalFormMode = "full" | "details" | "configuration";

interface HospitalFormModalProps {
    open: boolean;
    hospital?: HospitalDetail | null;
    mode?: HospitalFormMode;
    onClose: () => void;
    onSaved: (
        message: string,
        hospital?: HospitalDetail
    ) => void;
    onError: (message: string) => void;
}

interface HospitalFormState {
    name: string;
    code: string;
    address: string;
    city: string;
    country: string;
    phoneNumber: string;
    email: string;
    isActive: boolean;
    includeConfiguration: boolean;
    allowSelfRegistration: boolean;
    requireAdminApproval: boolean;
    isPubliclyVisible: boolean;
    allowPatientDoctorSelectionRequest: boolean;
    numberOfRooms: string;
    numberOfFloors: string;
    bedCapacity: string;
    facilityType: string;
    websiteUrl: string;
    logoUrl: string;
    primaryColor: string;
    secondaryColor: string;
    workingHours: string;
    emergencyContactNumber: string;
    description: string;
    termsAndConditionsUrl: string;
    privacyPolicyUrl: string;
}

const emptyForm: HospitalFormState = {
    name: "",
    code: "",
    address: "",
    city: "",
    country: "",
    phoneNumber: "",
    email: "",
    isActive: true,
    includeConfiguration: true,
    allowSelfRegistration: true,
    requireAdminApproval: true,
    isPubliclyVisible: true,
    allowPatientDoctorSelectionRequest: false,
    numberOfRooms: "0",
    numberOfFloors: "0",
    bedCapacity: "0",
    facilityType: "",
    websiteUrl: "",
    logoUrl: "",
    primaryColor: "",
    secondaryColor: "",
    workingHours: "",
    emergencyContactNumber: "",
    description: "",
    termsAndConditionsUrl: "",
    privacyPolicyUrl: "",
};

function emptyToNull(value: string): string | null {
    const trimmed = value.trim();
    return trimmed ? trimmed : null;
}

function toNumber(value: string): number {
    const parsed = Number(value);

    if (Number.isNaN(parsed)) {
        return 0;
    }

    return parsed;
}

function getInitialForm(
    hospital?: HospitalDetail | null
): HospitalFormState {
    if (!hospital) {
        return emptyForm;
    }

    const configuration = hospital.configuration;

    return {
        name: hospital.name,
        code: hospital.code,
        address: hospital.address ?? "",
        city: hospital.city ?? "",
        country: hospital.country ?? "",
        phoneNumber: hospital.phoneNumber ?? "",
        email: hospital.email ?? "",
        isActive: hospital.isActive,
        includeConfiguration: Boolean(configuration),
        allowSelfRegistration:
            configuration?.allowSelfRegistration ?? true,
        requireAdminApproval:
            configuration?.requireAdminApproval ?? true,
        isPubliclyVisible:
            configuration?.isPubliclyVisible ?? true,
        allowPatientDoctorSelectionRequest:
            configuration?.allowPatientDoctorSelectionRequest ?? false,
        numberOfRooms:
            configuration?.numberOfRooms?.toString() ?? "0",
        numberOfFloors:
            configuration?.numberOfFloors?.toString() ?? "0",
        bedCapacity:
            configuration?.bedCapacity?.toString() ?? "0",
        facilityType: configuration?.facilityType ?? "",
        websiteUrl: configuration?.websiteUrl ?? "",
        logoUrl: configuration?.logoUrl ?? "",
        primaryColor: configuration?.primaryColor ?? "",
        secondaryColor: configuration?.secondaryColor ?? "",
        workingHours: configuration?.workingHours ?? "",
        emergencyContactNumber:
            configuration?.emergencyContactNumber ?? "",
        description: configuration?.description ?? "",
        termsAndConditionsUrl:
            configuration?.termsAndConditionsUrl ?? "",
        privacyPolicyUrl: configuration?.privacyPolicyUrl ?? "",
    };
}

function getModalTitle(mode: HospitalFormMode, isEdit: boolean) {
    if (!isEdit) {
        return "Create Hospital";
    }

    if (mode === "details") {
        return "Edit Hospital Details";
    }

    if (mode === "configuration") {
        return "Edit Hospital Configuration";
    }

    return "Edit Hospital";
}

function getModalDescription(mode: HospitalFormMode, isEdit: boolean) {
    if (!isEdit) {
        return "Fill hospital information and optional configuration.";
    }

    if (mode === "details") {
        return "Update hospital name, code, address, contact information, and status.";
    }

    if (mode === "configuration") {
        return "Update registration, visibility, facility, branding, and policy settings.";
    }

    return "Update hospital information and configuration.";
}

export default function HospitalFormModal({
    open,
    hospital,
    mode = "full",
    onClose,
    onSaved,
    onError,
}: HospitalFormModalProps) {
    const [form, setForm] = useState<HospitalFormState>(() =>
        getInitialForm(hospital)
    );

    const [saving, setSaving] = useState(false);

    const isEdit = Boolean(hospital);
    const showDetailsSection =
        mode === "full" || mode === "details" || !isEdit;
    const showConfigurationSection =
        mode === "full" || mode === "configuration" || !isEdit;

    function updateField<K extends keyof HospitalFormState>(
        key: K,
        value: HospitalFormState[K]
    ) {
        setForm((current) => ({
            ...current,
            [key]: value,
        }));
    }

    function buildConfiguration():
        | HospitalConfigurationRequest
        | null {
        if (!form.includeConfiguration) {
            return null;
        }

        return {
            allowSelfRegistration: form.allowSelfRegistration,
            requireAdminApproval: form.requireAdminApproval,
            isPubliclyVisible: form.isPubliclyVisible,
            allowPatientDoctorSelectionRequest:
                form.allowPatientDoctorSelectionRequest,
            numberOfRooms: toNumber(form.numberOfRooms),
            numberOfFloors: toNumber(form.numberOfFloors),
            bedCapacity: toNumber(form.bedCapacity),
            facilityType: emptyToNull(form.facilityType),
            websiteUrl: emptyToNull(form.websiteUrl),
            logoUrl: emptyToNull(form.logoUrl),
            primaryColor: emptyToNull(form.primaryColor),
            secondaryColor: emptyToNull(form.secondaryColor),
            workingHours: emptyToNull(form.workingHours),
            emergencyContactNumber:
                emptyToNull(form.emergencyContactNumber),
            description: emptyToNull(form.description),
            termsAndConditionsUrl:
                emptyToNull(form.termsAndConditionsUrl),
            privacyPolicyUrl: emptyToNull(form.privacyPolicyUrl),
        };
    }

    function buildCreateRequest(): CreateHospitalRequest {
        return {
            name: form.name.trim(),
            code: form.code.trim(),
            address: emptyToNull(form.address),
            city: emptyToNull(form.city),
            country: emptyToNull(form.country),
            phoneNumber: emptyToNull(form.phoneNumber),
            email: emptyToNull(form.email),
            isActive: form.isActive,
            configuration: buildConfiguration(),
        };
    }

    function buildUpdateRequest(): UpdateHospitalRequest {
        return {
            ...buildCreateRequest(),
            configuration:
                mode === "configuration"
                    ? buildConfiguration()
                    : mode === "full"
                        ? buildConfiguration()
                        : undefined,
            isConfigurationUpdate: mode === "configuration",
        };
    }

    async function handleSubmit(event: FormEvent) {
        event.preventDefault();

        if (!form.name.trim()) {
            onError("Hospital name is required.");
            return;
        }

        if (!form.code.trim()) {
            onError("Hospital code is required.");
            return;
        }

        if (
            isEdit &&
            mode === "configuration" &&
            hospital &&
            !hospital.isActive
        ) {
            onError(
                "Cannot edit configuration for an inactive hospital. Activate the hospital first."
            );
            return;
        }

        setSaving(true);

        const result =
            isEdit && hospital
                ? await updateHospital(hospital.id, buildUpdateRequest())
                : await createHospital(buildCreateRequest());

        setSaving(false);

        if (!result.success) {
            onError(result.message);
            return;
        }

        onSaved(result.message, result.data);
    }

    if (!open) {
        return null;
    }

    return (
        <div className="entity-modal-backdrop">
            <div className="entity-modal wide">
                <div className="entity-modal-header">
                    <div>
                        <h2>{getModalTitle(mode, isEdit)}</h2>

                        <p>{getModalDescription(mode, isEdit)}</p>
                    </div>

                    <button
                        type="button"
                        className="modal-close-button"
                        onClick={onClose}
                        disabled={saving}
                    >
                        ×
                    </button>
                </div>

                <form
                    className="entity-modal-body"
                    onSubmit={handleSubmit}
                >
                    {showDetailsSection && (
                        <>
                            <div className="form-section-title">
                                Hospital Details
                            </div>

                            <div className="form-grid two-columns">
                                <label>
                                    Name
                                    <input
                                        type="text"
                                        value={form.name}
                                        onChange={(event) =>
                                            updateField("name", event.target.value)
                                        }
                                        required
                                    />
                                </label>

                                <label>
                                    Code
                                    <input
                                        type="text"
                                        value={form.code}
                                        onChange={(event) =>
                                            updateField("code", event.target.value)
                                        }
                                        required
                                    />
                                </label>

                                <label>
                                    City
                                    <input
                                        type="text"
                                        value={form.city}
                                        onChange={(event) =>
                                            updateField("city", event.target.value)
                                        }
                                    />
                                </label>

                                <label>
                                    Country
                                    <input
                                        type="text"
                                        value={form.country}
                                        onChange={(event) =>
                                            updateField("country", event.target.value)
                                        }
                                    />
                                </label>

                                <label>
                                    Phone Number
                                    <input
                                        type="text"
                                        value={form.phoneNumber}
                                        onChange={(event) =>
                                            updateField(
                                                "phoneNumber",
                                                event.target.value
                                            )
                                        }
                                    />
                                </label>

                                <label>
                                    Email
                                    <input
                                        type="email"
                                        value={form.email}
                                        onChange={(event) =>
                                            updateField("email", event.target.value)
                                        }
                                    />
                                </label>
                            </div>

                            <label>
                                Address
                                <input
                                    type="text"
                                    value={form.address}
                                    onChange={(event) =>
                                        updateField("address", event.target.value)
                                    }
                                />
                            </label>

                            <label className="checkbox-row">
                                <input
                                    type="checkbox"
                                    checked={form.isActive}
                                    onChange={(event) =>
                                        updateField(
                                            "isActive",
                                            event.target.checked
                                        )
                                    }
                                />
                                Active hospital
                            </label>
                        </>
                    )}

                    {showConfigurationSection && (
                        <div className="configuration-panel">
                            <label className="checkbox-row">
                                <input
                                    type="checkbox"
                                    checked={form.includeConfiguration}
                                    onChange={(event) =>
                                        updateField(
                                            "includeConfiguration",
                                            event.target.checked
                                        )
                                    }
                                />
                                Include hospital configuration
                            </label>

                            {form.includeConfiguration && (
                                <div className="configuration-fields">
                                    <div className="form-grid two-columns">
                                        <label className="checkbox-row">
                                            <input
                                                type="checkbox"
                                                checked={form.allowSelfRegistration}
                                                onChange={(event) =>
                                                    updateField(
                                                        "allowSelfRegistration",
                                                        event.target.checked
                                                    )
                                                }
                                            />
                                            Allow self registration
                                        </label>

                                        <label className="checkbox-row">
                                            <input
                                                type="checkbox"
                                                checked={form.requireAdminApproval}
                                                onChange={(event) =>
                                                    updateField(
                                                        "requireAdminApproval",
                                                        event.target.checked
                                                    )
                                                }
                                            />
                                            Require admin approval
                                        </label>

                                        <label className="checkbox-row">
                                            <input
                                                type="checkbox"
                                                checked={form.isPubliclyVisible}
                                                onChange={(event) =>
                                                    updateField(
                                                        "isPubliclyVisible",
                                                        event.target.checked
                                                    )
                                                }
                                            />
                                            Publicly visible
                                        </label>

                                        <label className="checkbox-row">
                                            <input
                                                type="checkbox"
                                                checked={
                                                    form.allowPatientDoctorSelectionRequest
                                                }
                                                onChange={(event) =>
                                                    updateField(
                                                        "allowPatientDoctorSelectionRequest",
                                                        event.target.checked
                                                    )
                                                }
                                            />
                                            Allow doctor selection request
                                        </label>
                                    </div>

                                    <div className="form-grid three-columns">
                                        <label>
                                            Number of Rooms
                                            <input
                                                type="number"
                                                min="0"
                                                value={form.numberOfRooms}
                                                onChange={(event) =>
                                                    updateField(
                                                        "numberOfRooms",
                                                        event.target.value
                                                    )
                                                }
                                            />
                                        </label>

                                        <label>
                                            Number of Floors
                                            <input
                                                type="number"
                                                min="0"
                                                value={form.numberOfFloors}
                                                onChange={(event) =>
                                                    updateField(
                                                        "numberOfFloors",
                                                        event.target.value
                                                    )
                                                }
                                            />
                                        </label>

                                        <label>
                                            Bed Capacity
                                            <input
                                                type="number"
                                                min="0"
                                                value={form.bedCapacity}
                                                onChange={(event) =>
                                                    updateField(
                                                        "bedCapacity",
                                                        event.target.value
                                                    )
                                                }
                                            />
                                        </label>
                                    </div>

                                    <div className="form-grid two-columns">
                                        <label>
                                            Facility Type
                                            <input
                                                type="text"
                                                value={form.facilityType}
                                                onChange={(event) =>
                                                    updateField(
                                                        "facilityType",
                                                        event.target.value
                                                    )
                                                }
                                            />
                                        </label>

                                        <label>
                                            Working Hours
                                            <input
                                                type="text"
                                                value={form.workingHours}
                                                onChange={(event) =>
                                                    updateField(
                                                        "workingHours",
                                                        event.target.value
                                                    )
                                                }
                                            />
                                        </label>

                                        <label>
                                            Emergency Contact
                                            <input
                                                type="text"
                                                value={form.emergencyContactNumber}
                                                onChange={(event) =>
                                                    updateField(
                                                        "emergencyContactNumber",
                                                        event.target.value
                                                    )
                                                }
                                            />
                                        </label>

                                        <label>
                                            Website URL
                                            <input
                                                type="text"
                                                value={form.websiteUrl}
                                                onChange={(event) =>
                                                    updateField(
                                                        "websiteUrl",
                                                        event.target.value
                                                    )
                                                }
                                            />
                                        </label>

                                        <label>
                                            Logo URL
                                            <input
                                                type="text"
                                                value={form.logoUrl}
                                                onChange={(event) =>
                                                    updateField(
                                                        "logoUrl",
                                                        event.target.value
                                                    )
                                                }
                                            />
                                        </label>

                                        <label>
                                            Primary Color
                                            <input
                                                type="text"
                                                value={form.primaryColor}
                                                onChange={(event) =>
                                                    updateField(
                                                        "primaryColor",
                                                        event.target.value
                                                    )
                                                }
                                            />
                                        </label>

                                        <label>
                                            Secondary Color
                                            <input
                                                type="text"
                                                value={form.secondaryColor}
                                                onChange={(event) =>
                                                    updateField(
                                                        "secondaryColor",
                                                        event.target.value
                                                    )
                                                }
                                            />
                                        </label>

                                        <label>
                                            Terms URL
                                            <input
                                                type="text"
                                                value={form.termsAndConditionsUrl}
                                                onChange={(event) =>
                                                    updateField(
                                                        "termsAndConditionsUrl",
                                                        event.target.value
                                                    )
                                                }
                                            />
                                        </label>

                                        <label>
                                            Privacy Policy URL
                                            <input
                                                type="text"
                                                value={form.privacyPolicyUrl}
                                                onChange={(event) =>
                                                    updateField(
                                                        "privacyPolicyUrl",
                                                        event.target.value
                                                    )
                                                }
                                            />
                                        </label>
                                    </div>

                                    <label>
                                        Description
                                        <textarea
                                            value={form.description}
                                            onChange={(event) =>
                                                updateField(
                                                    "description",
                                                    event.target.value
                                                )
                                            }
                                        />
                                    </label>
                                </div>
                            )}
                        </div>
                    )}

                    <div className="entity-modal-actions">
                        <button
                            type="button"
                            className="secondary-button"
                            onClick={onClose}
                            disabled={saving}
                        >
                            Cancel
                        </button>

                        <button
                            type="submit"
                            className="primary-button"
                            disabled={saving}
                        >
                            {saving
                                ? "Saving..."
                                : isEdit
                                    ? "Save Changes"
                                    : "Create Hospital"}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
}