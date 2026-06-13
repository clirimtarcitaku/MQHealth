import { useEffect, useRef, useState } from "react";
import {
    getMyProfile,
    getProfilePictureSrc,
    updateMyProfileSettings,
} from "../services/profileService";
import type { Profile } from "../types/profile.types";
import Toast from "../../../shared/components/Toast";

import "../styles/profile.css";

interface ProfileModalProps {
    open: boolean;
    onClose: () => void;
    onProfileUpdated?: (profile: Profile) => void;
}

export default function ProfileModal({
    open,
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

    const hasAnyChanges =
        hasProfileChanges ||
        hasPictureChanges ||
        hasPasswordChanges;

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

            const result = await getMyProfile();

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

            const result = await updateMyProfileSettings({
                firstName: form.firstName.trim(),
                lastName: form.lastName.trim(),
                homeAddress: form.homeAddress.trim() || null,
                profilePictureFile: selectedProfilePictureFile,
                currentPassword: hasPasswordChanges
                    ? passwordForm.currentPassword
                    : undefined,
                newPassword: hasPasswordChanges
                    ? passwordForm.newPassword
                    : undefined,
                confirmPassword: hasPasswordChanges
                    ? passwordForm.confirmPassword
                    : undefined,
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
                resetPasswordForm();
                setShowPasswordSection(false);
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
        <div className="profile-modal-backdrop">
            <Toast
                message={toastMessage}
                type={toastType}
                onClose={() => setToastMessage(null)}
            />

            <div className="profile-modal">
                <div className="profile-modal-header">
                    <div>
                        <h2>My Profile</h2>
                        <p>Preview changes, then save everything at once.</p>
                    </div>

                    <button
                        type="button"
                        className="profile-modal-close-button"
                        onClick={closeModal}
                        aria-label="Close profile modal"
                    >
                        <span aria-hidden="true" />
                    </button>
                </div>

                <div className="profile-modal-body">
                    {loading ? (
                        <p className="loading-text">Loading profile...</p>
                    ) : (
                        <form className="form" onSubmit={submitSettings}>
                            <div className="profile-picture-section">
                                <div className="profile-picture-preview">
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
                                        className="hidden-file-input"
                                        onChange={handleProfilePictureChange}
                                    />

                                    <div className="picture-actions">
                                        <button
                                            type="button"
                                            className="secondary-button"
                                            onClick={() =>
                                                fileInputRef.current?.click()
                                            }
                                        >
                                            Choose picture
                                        </button>

                                        {selectedProfilePictureFile && (
                                            <button
                                                type="button"
                                                className="secondary-button"
                                                onClick={clearSelectedProfilePicture}
                                            >
                                                Remove selected
                                            </button>
                                        )}
                                    </div>
                                </div>
                            </div>

                            {profile && (
                                <div className="profile-summary">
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

                            <div className="form-group">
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

                            <div className="form-group">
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

                            <div className="form-group">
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

                            <div className="change-password-panel">
                                <button
                                    type="button"
                                    className="change-password-toggle"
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
                                    <div className="change-password-form">
                                        <p className="change-password-help">
                                            Fill these fields only if you want to
                                            change your password. The password
                                            is updated together with Save changes.
                                        </p>

                                        <div className="form-group">
                                            <label>Current password</label>

                                            <div className="password-input-wrapper">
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
                                                    className="password-toggle-button"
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
                                                    {showPasswords.currentPassword
                                                        ? "🙈"
                                                        : "👁"}
                                                </button>
                                            </div>
                                        </div>

                                        <div className="form-group">
                                            <label>New password</label>

                                            <div className="password-input-wrapper">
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
                                                    className="password-toggle-button"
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
                                                    {showPasswords.newPassword
                                                        ? "🙈"
                                                        : "👁"}
                                                </button>
                                            </div>
                                        </div>

                                        <div className="form-group">
                                            <label>Confirm new password</label>

                                            <div className="password-input-wrapper">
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
                                                    className="password-toggle-button"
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
                                                    {showPasswords.confirmPassword
                                                        ? "🙈"
                                                        : "👁"}
                                                </button>
                                            </div>
                                        </div>

                                        <button
                                            type="button"
                                            className="secondary-button"
                                            onClick={resetPasswordForm}
                                        >
                                            Clear password fields
                                        </button>
                                    </div>
                                )}
                            </div>

                            <div className="profile-modal-actions">
                                <button
                                    type="button"
                                    className="secondary-button"
                                    onClick={closeModal}
                                >
                                    Cancel
                                </button>

                                <button
                                    type="submit"
                                    className="primary-button"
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