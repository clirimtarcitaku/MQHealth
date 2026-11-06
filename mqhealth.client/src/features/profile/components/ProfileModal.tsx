import EyeIcon from "../../../shared/components/EyeIcon";
import { useEffect, useRef, useState } from "react";
import {
    getMyProfile,
    getProfilePictureSrc,
    updateMyProfile,
} from "../services/profileService";
import { changePassword } from "../../auth/services/authService";
import { useAuthStore } from "../../auth/store/authStore";
import type { Profile } from "../types/profile.types";
import Toast from "../../../shared/components/Toast";
import DoctorProfileFields, {
    type DoctorProfileFormValues,
} from "../../doctor/components/DoctorProfileFields";
import PatientProfileFields, {
    type PatientProfileFormValues,
} from "../../patient/components/PatientProfileFields";
import {
    completeDoctorProfile,
    getMyDoctorProfile,
} from "../../doctor/services/doctorService";
import {
    completePatientProfile,
    getMyPatientProfile,
} from "../../patient/services/patientService";
import type { Gender } from "../../patient/types/patient.types";

import profileStyles from "../styles/profile.module.css";
import usersStyles from "../../users/styles/users.module.css";
import { moduleClasses } from "../../../shared/utils/cx";

const cx = moduleClasses(profileStyles, usersStyles);

export type ProfileRole = "admin" | "doctor" | "patient";

interface ProfileModalProps {
    open: boolean;
    role?: ProfileRole;
    onClose: () => void;
    onProfileUpdated?: (profile: Profile) => void;
}

const emptyDoctorValues: DoctorProfileFormValues = {
    specialty: "",
    licenseNumber: "",
    biography: "",
};

const emptyPatientValues: PatientProfileFormValues = {
    dateOfBirth: "",
    gender: "",
    emergencyContactName: "",
    emergencyContactPhone: "",
};

function sameValues<T extends object>(a: T, b: T) {
    return (Object.keys(a) as (keyof T)[]).every(
        (key) => String(a[key]).trim() === String(b[key]).trim()
    );
}

export default function ProfileModal({
    open,
    role = "admin",
    onClose,
    onProfileUpdated,
}: ProfileModalProps) {
    const fileInputRef = useRef<HTMLInputElement | null>(null);

    const [profile, setProfile] = useState<Profile | null>(null);

    const [form, setForm] = useState({
        firstName: "",
        lastName: "",
        homeAddress: "",
    });

    const [originalForm, setOriginalForm] = useState({
        firstName: "",
        lastName: "",
        homeAddress: "",
    });

    const [doctorValues, setDoctorValues] =
        useState<DoctorProfileFormValues>(emptyDoctorValues);
    const [originalDoctorValues, setOriginalDoctorValues] =
        useState<DoctorProfileFormValues>(emptyDoctorValues);

    const [patientValues, setPatientValues] =
        useState<PatientProfileFormValues>(emptyPatientValues);
    const [originalPatientValues, setOriginalPatientValues] =
        useState<PatientProfileFormValues>(emptyPatientValues);
    const [patientMrn, setPatientMrn] = useState<string | null>(null);

    const [selectedProfilePictureFile, setSelectedProfilePictureFile] =
        useState<File | null>(null);

    const [profilePicturePreviewUrl, setProfilePicturePreviewUrl] =
        useState<string | null>(null);

    const [passwordForm, setPasswordForm] = useState({
        currentPassword: "",
        newPassword: "",
        confirmPassword: "",
    });

    const [showPasswordSection, setShowPasswordSection] = useState(false);

    const [showPasswords, setShowPasswords] = useState({
        currentPassword: false,
        newPassword: false,
        confirmPassword: false,
    });

    const [loading, setLoading] = useState(false);
    const [saving, setSaving] = useState(false);

    const [toastMessage, setToastMessage] = useState<string | null>(null);
    const [toastType, setToastType] =
        useState<"success" | "error">("success");

    const savedProfilePictureSrc = getProfilePictureSrc(profile);
    const displayedProfilePictureSrc =
        profilePicturePreviewUrl ?? savedProfilePictureSrc;

    const hasProfileChanges =
        form.firstName.trim() !== originalForm.firstName ||
        form.lastName.trim() !== originalForm.lastName ||
        form.homeAddress.trim() !== originalForm.homeAddress;

    const hasPictureChanges =
        selectedProfilePictureFile !== null;

    const hasPasswordChanges =
        passwordForm.currentPassword.length > 0 ||
        passwordForm.newPassword.length > 0 ||
        passwordForm.confirmPassword.length > 0;

    const hasRoleChanges =
        role === "doctor"
            ? !sameValues(doctorValues, originalDoctorValues)
            : role === "patient"
                ? !sameValues(patientValues, originalPatientValues)
                : false;

    const hasAccountChanges =
        hasProfileChanges ||
        hasPictureChanges ||
        hasPasswordChanges;

    const hasAnyChanges = hasAccountChanges || hasRoleChanges;

    const showToast = (
        message: string,
        type: "success" | "error"
    ) => {
        setToastMessage(message);
        setToastType(type);
    };

    function closeModal() {
        setToastMessage(null);
        clearSelectedProfilePicture();
        resetPasswordForm();
        onClose();
    }

    function updatePasswordField(
        field: keyof typeof passwordForm,
        value: string
    ) {
        setPasswordForm((current) => ({
            ...current,
            [field]: value,
        }));
    }

    function togglePasswordVisibility(
        field: keyof typeof showPasswords
    ) {
        setShowPasswords((current) => ({
            ...current,
            [field]: !current[field],
        }));
    }

    function resetPasswordForm() {
        setPasswordForm({
            currentPassword: "",
            newPassword: "",
            confirmPassword: "",
        });

        setShowPasswords({
            currentPassword: false,
            newPassword: false,
            confirmPassword: false,
        });
    }

    function clearSelectedProfilePicture() {
        if (profilePicturePreviewUrl) {
            URL.revokeObjectURL(profilePicturePreviewUrl);
        }

        setSelectedProfilePictureFile(null);
        setProfilePicturePreviewUrl(null);

        if (fileInputRef.current) {
            fileInputRef.current.value = "";
        }
    }

    async function loadProfile() {
        try {
            setLoading(true);
            setToastMessage(null);

            const [result] = await Promise.all([
                getMyProfile(),
                loadRoleProfile(),
            ]);

            if (!result.success || !result.profile) {
                showToast(
                    result.message || "Could not load profile.",
                    "error"
                );
                return;
            }

            const loadedForm = {
                firstName: result.profile.firstName,
                lastName: result.profile.lastName,
                homeAddress: result.profile.homeAddress ?? "",
            };

            setProfile(result.profile);
            onProfileUpdated?.(result.profile);

            setForm(loadedForm);
            setOriginalForm(loadedForm);
        } catch {
            showToast(
                "Something went wrong while loading your profile.",
                "error"
            );
        } finally {
            setLoading(false);
        }
    }

    async function loadRoleProfile() {
        if (role === "doctor") {
            const details = await getMyDoctorProfile();
            const values: DoctorProfileFormValues = {
                specialty: details?.specialty ?? "",
                licenseNumber: details?.licenseNumber ?? "",
                biography: details?.biography ?? "",
            };

            setDoctorValues(values);
            setOriginalDoctorValues(values);
        }

        if (role === "patient") {
            const details = await getMyPatientProfile();
            const values: PatientProfileFormValues = {
                dateOfBirth: details?.dateOfBirth ?? "",
                gender:
                    details?.genderValue != null
                        ? String(details.genderValue)
                        : "",
                emergencyContactName: details?.emergencyContactName ?? "",
                emergencyContactPhone: details?.emergencyContactPhone ?? "",
            };

            setPatientValues(values);
            setOriginalPatientValues(values);
            setPatientMrn(details?.mrn ?? null);
        }
    }

    async function saveRoleProfile(): Promise<{ success: boolean; message: string }> {
        if (role === "doctor") {
            const result = await completeDoctorProfile({
                specialty: doctorValues.specialty.trim(),
                licenseNumber: doctorValues.licenseNumber.trim(),
                biography: doctorValues.biography.trim() || undefined,
            });

            if (result.success) {
                setOriginalDoctorValues(doctorValues);
            }

            return result;
        }

        const result = await completePatientProfile({
            dateOfBirth: patientValues.dateOfBirth,
            gender: Number(patientValues.gender) as Gender,
            emergencyContactName: patientValues.emergencyContactName.trim(),
            emergencyContactPhone: patientValues.emergencyContactPhone.trim(),
        });

        if (result.success) {
            setOriginalPatientValues(patientValues);
        }

        return result;
    }

    async function submitSettings(e: React.FormEvent) {
        e.preventDefault();

        if (!hasAnyChanges) {
            showToast("No changes to save.", "error");
            return;
        }

        if (hasPasswordChanges) {
            if (
                !passwordForm.currentPassword ||
                !passwordForm.newPassword ||
                !passwordForm.confirmPassword
            ) {
                showToast(
                    "Fill all password fields before saving.",
                    "error"
                );
                return;
            }

            if (passwordForm.newPassword !== passwordForm.confirmPassword) {
                showToast("New passwords do not match.", "error");
                return;
            }

            if (passwordForm.newPassword.length < 8) {
                showToast(
                    "New password must be at least 8 characters long.",
                    "error"
                );
                return;
            }

            if (passwordForm.currentPassword === passwordForm.newPassword) {
                showToast(
                    "New password must be different from current password.",
                    "error"
                );
                return;
            }
        }

        try {
            setSaving(true);
            setToastMessage(null);

            if (hasRoleChanges) {
                const roleResult = await saveRoleProfile();

                if (!roleResult.success) {
                    showToast(roleResult.message, "error");
                    return;
                }

                if (!hasAccountChanges) {
                    showToast(roleResult.message, "success");
                    return;
                }
            }

            if (hasPasswordChanges) {
                // Signs out every other session and returns a fresh token
                // pair for this one.
                const passwordResult = await changePassword({
                    currentPassword: passwordForm.currentPassword,
                    newPassword: passwordForm.newPassword,
                    confirmPassword: passwordForm.confirmPassword,
                });

                if (!passwordResult.success || !passwordResult.token) {
                    showToast(passwordResult.message, "error");
                    return;
                }

                useAuthStore.getState().setAuth(
                    passwordResult.token,
                    passwordResult.role ?? useAuthStore.getState().role ?? "",
                    passwordResult.mustChangePassword
                );

                resetPasswordForm();
                setShowPasswordSection(false);

                if (!hasProfileChanges && !hasPictureChanges) {
                    showToast(passwordResult.message, "success");
                    return;
                }
            }

            const result = await updateMyProfile({
                firstName: form.firstName.trim(),
                lastName: form.lastName.trim(),
                homeAddress: form.homeAddress.trim() || null,
                profilePictureFile: selectedProfilePictureFile,
            });

            showToast(
                result.message,
                result.success ? "success" : "error"
            );

            if (result.success && result.profile) {
                const updatedForm = {
                    firstName: result.profile.firstName,
                    lastName: result.profile.lastName,
                    homeAddress: result.profile.homeAddress ?? "",
                };

                setProfile(result.profile);
                onProfileUpdated?.(result.profile);

                setForm(updatedForm);
                setOriginalForm(updatedForm);

                clearSelectedProfilePicture();
            }
        } catch {
            showToast(
                "Something went wrong while saving your profile settings.",
                "error"
            );
        } finally {
            setSaving(false);
        }
    }

    function handleProfilePictureChange(
        e: React.ChangeEvent<HTMLInputElement>
    ) {
        const file = e.target.files?.[0];

        if (!file) {
            return;
        }

        const allowedTypes = [
            "image/jpeg",
            "image/png",
            "image/webp",
        ];

        if (!allowedTypes.includes(file.type)) {
            showToast(
                "Only JPG, PNG, and WEBP images are allowed.",
                "error"
            );
            e.target.value = "";
            return;
        }

        if (file.size > 2 * 1024 * 1024) {
            showToast(
                "Profile picture cannot exceed 2 MB.",
                "error"
            );
            e.target.value = "";
            return;
        }

        if (profilePicturePreviewUrl) {
            URL.revokeObjectURL(profilePicturePreviewUrl);
        }

        setSelectedProfilePictureFile(file);
        setProfilePicturePreviewUrl(URL.createObjectURL(file));
        setToastMessage(null);
    }

    useEffect(() => {
        if (open) {
            loadProfile();
            resetPasswordForm();
            setShowPasswordSection(false);
            clearSelectedProfilePicture();
        }
    }, [open]);

    useEffect(() => {
        return () => {
            if (profilePicturePreviewUrl) {
                URL.revokeObjectURL(profilePicturePreviewUrl);
            }
        };
    }, [profilePicturePreviewUrl]);

    if (!open) {
        return null;
    }

    return (
        <div className={cx("profile-modal-backdrop")}>
            <Toast
                message={toastMessage}
                type={toastType}
                onClose={() => setToastMessage(null)}
            />

            <div className={cx("profile-modal")}>
                <div className={cx("profile-modal-header")}>
                    <div>
                        <h2>My Profile</h2>
                        <p>Preview changes, then save everything at once.</p>
                    </div>

                    <button
                        type="button"
                        className={cx("profile-modal-close-button")}
                        onClick={closeModal}
                        aria-label="Close profile modal"
                    >
                        <span aria-hidden="true" />
                    </button>
                </div>

                <div className={cx("profile-modal-body")}>
                    {loading ? (
                        <p className={cx("loading-text")}>Loading profile...</p>
                    ) : (
                        <form className={cx("form")} onSubmit={submitSettings}>
                            <div className={cx("profile-picture-section")}>
                                <div className={cx("profile-picture-preview")}>
                                    {displayedProfilePictureSrc ? (
                                        <img
                                            src={displayedProfilePictureSrc}
                                            alt="Profile"
                                        />
                                    ) : (
                                        <span>
                                            {profile?.firstName?.[0] ?? "U"}
                                        </span>
                                    )}
                                </div>

                                <div>
                                    <h3>Profile picture</h3>
                                    <p>
                                        JPG, PNG, or WEBP. Maximum size 2 MB.
                                        The picture is saved only when you click
                                        Save changes.
                                    </p>

                                    <input
                                        ref={fileInputRef}
                                        type="file"
                                        accept="image/jpeg,image/png,image/webp"
                                        className={cx("hidden-file-input")}
                                        onChange={handleProfilePictureChange}
                                    />

                                    <div className={cx("picture-actions")}>
                                        <button
                                            type="button"
                                            className={cx("secondary-button")}
                                            onClick={() =>
                                                fileInputRef.current?.click()
                                            }
                                        >
                                            Choose picture
                                        </button>

                                        {selectedProfilePictureFile && (
                                            <button
                                                type="button"
                                                className={cx("secondary-button")}
                                                onClick={clearSelectedProfilePicture}
                                            >
                                                Remove selected
                                            </button>
                                        )}
                                    </div>
                                </div>
                            </div>

                            {profile && (
                                <div className={cx("profile-summary")}>
                                    <div>
                                        <span>Email</span>
                                        <strong>{profile.email}</strong>
                                    </div>

                                    <div>
                                        <span>Role</span>
                                        <strong>{profile.role}</strong>
                                    </div>

                                    <div>
                                        <span>Status</span>
                                        <strong>{profile.status}</strong>
                                    </div>
                                </div>
                            )}

                            <div className={cx("form-group")}>
                                <label>First name</label>

                                <input
                                    value={form.firstName}
                                    onChange={(e) =>
                                        setForm((current) => ({
                                            ...current,
                                            firstName: e.target.value,
                                        }))
                                    }
                                    required
                                />
                            </div>

                            <div className={cx("form-group")}>
                                <label>Last name</label>

                                <input
                                    value={form.lastName}
                                    onChange={(e) =>
                                        setForm((current) => ({
                                            ...current,
                                            lastName: e.target.value,
                                        }))
                                    }
                                    required
                                />
                            </div>

                            <div className={cx("form-group")}>
                                <label>Address</label>

                                <input
                                    value={form.homeAddress}
                                    onChange={(e) =>
                                        setForm((current) => ({
                                            ...current,
                                            homeAddress: e.target.value,
                                        }))
                                    }
                                    placeholder="Enter your address"
                                />
                            </div>

                            {role === "doctor" && (
                                <fieldset className={cx("profile-role-section")}>
                                    <legend>Doctor details</legend>

                                    <DoctorProfileFields
                                        values={doctorValues}
                                        disabled={saving}
                                        onChange={(field, value) =>
                                            setDoctorValues((current) => ({
                                                ...current,
                                                [field]: value,
                                            }))
                                        }
                                    />
                                </fieldset>
                            )}

                            {role === "patient" && (
                                <fieldset className={cx("profile-role-section")}>
                                    <legend>Patient details</legend>

                                    {patientMrn && (
                                        <p className={cx("profile-role-note")}>
                                            Medical record number: <strong>{patientMrn}</strong>
                                        </p>
                                    )}

                                    <PatientProfileFields
                                        values={patientValues}
                                        disabled={saving}
                                        onChange={(field, value) =>
                                            setPatientValues((current) => ({
                                                ...current,
                                                [field]: value,
                                            }))
                                        }
                                    />
                                </fieldset>
                            )}

                            <div className={cx("change-password-panel")}>
                                <button
                                    type="button"
                                    className={cx("change-password-toggle")}
                                    onClick={() =>
                                        setShowPasswordSection(
                                            (current) => !current
                                        )
                                    }
                                >
                                    <span>Change password</span>
                                    <span>
                                        {showPasswordSection ? "▲" : "▼"}
                                    </span>
                                </button>

                                {showPasswordSection && (
                                    <div className={cx("change-password-form")}>
                                        <p className={cx("change-password-help")}>
                                            Fill these fields only if you want to
                                            change your password. The password
                                            is updated together with Save changes.
                                        </p>

                                        <div className={cx("form-group")}>
                                            <label>Current password</label>

                                            <div className={cx("password-input-wrapper")}>
                                                <input
                                                    type={
                                                        showPasswords.currentPassword
                                                            ? "text"
                                                            : "password"
                                                    }
                                                    value={
                                                        passwordForm.currentPassword
                                                    }
                                                    onChange={(e) =>
                                                        updatePasswordField(
                                                            "currentPassword",
                                                            e.target.value
                                                        )
                                                    }
                                                />

                                                <button
                                                    type="button"
                                                    className={cx("password-toggle-button")}
                                                    onClick={() =>
                                                        togglePasswordVisibility(
                                                            "currentPassword"
                                                        )
                                                    }
                                                    aria-label={
                                                        showPasswords.currentPassword
                                                            ? "Hide current password"
                                                            : "Show current password"
                                                    }
                                                >
                                                    <EyeIcon crossed={showPasswords.currentPassword} />
                                                </button>
                                            </div>
                                        </div>

                                        <div className={cx("form-group")}>
                                            <label>New password</label>

                                            <div className={cx("password-input-wrapper")}>
                                                <input
                                                    type={
                                                        showPasswords.newPassword
                                                            ? "text"
                                                            : "password"
                                                    }
                                                    value={
                                                        passwordForm.newPassword
                                                    }
                                                    onChange={(e) =>
                                                        updatePasswordField(
                                                            "newPassword",
                                                            e.target.value
                                                        )
                                                    }
                                                />

                                                <button
                                                    type="button"
                                                    className={cx("password-toggle-button")}
                                                    onClick={() =>
                                                        togglePasswordVisibility(
                                                            "newPassword"
                                                        )
                                                    }
                                                    aria-label={
                                                        showPasswords.newPassword
                                                            ? "Hide new password"
                                                            : "Show new password"
                                                    }
                                                >
                                                    <EyeIcon crossed={showPasswords.newPassword} />
                                                </button>
                                            </div>
                                        </div>

                                        <div className={cx("form-group")}>
                                            <label>Confirm new password</label>

                                            <div className={cx("password-input-wrapper")}>
                                                <input
                                                    type={
                                                        showPasswords.confirmPassword
                                                            ? "text"
                                                            : "password"
                                                    }
                                                    value={
                                                        passwordForm.confirmPassword
                                                    }
                                                    onChange={(e) =>
                                                        updatePasswordField(
                                                            "confirmPassword",
                                                            e.target.value
                                                        )
                                                    }
                                                />

                                                <button
                                                    type="button"
                                                    className={cx("password-toggle-button")}
                                                    onClick={() =>
                                                        togglePasswordVisibility(
                                                            "confirmPassword"
                                                        )
                                                    }
                                                    aria-label={
                                                        showPasswords.confirmPassword
                                                            ? "Hide confirm password"
                                                            : "Show confirm password"
                                                    }
                                                >
                                                    <EyeIcon crossed={showPasswords.confirmPassword} />
                                                </button>
                                            </div>
                                        </div>

                                        <button
                                            type="button"
                                            className={cx("secondary-button")}
                                            onClick={resetPasswordForm}
                                        >
                                            Clear password fields
                                        </button>
                                    </div>
                                )}
                            </div>

                            <div className={cx("profile-modal-actions")}>
                                <button
                                    type="button"
                                    className={cx("secondary-button")}
                                    onClick={closeModal}
                                >
                                    Cancel
                                </button>

                                <button
                                    type="submit"
                                    className={cx("primary-button")}
                                    disabled={saving || !hasAnyChanges}
                                >
                                    {saving ? "Saving..." : "Save changes"}
                                </button>
                            </div>
                        </form>
                    )}
                </div>
            </div>
        </div>
    );
}