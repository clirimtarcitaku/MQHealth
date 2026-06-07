import { useEffect, useRef, useState } from "react";
import {
    getMyProfile,
    getProfilePictureSrc,
    updateMyProfile,
    uploadMyProfilePicture,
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

    const [loading, setLoading] = useState(false);
    const [saving, setSaving] = useState(false);
    const [uploadingPicture, setUploadingPicture] = useState(false);

    const [toastMessage, setToastMessage] = useState<string | null>(null);
    const [toastType, setToastType] =
        useState<"success" | "error">("success");

    const profilePictureSrc = getProfilePictureSrc(profile);

    const showToast = (
        message: string,
        type: "success" | "error"
    ) => {
        setToastMessage(message);
        setToastType(type);
    };

    function closeModal() {
        setToastMessage(null);
        onClose();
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

            setProfile(result.profile);
            onProfileUpdated?.(result.profile);

            setForm({
                firstName: result.profile.firstName,
                lastName: result.profile.lastName,
                homeAddress: result.profile.homeAddress ?? "",
            });
        } catch {
            showToast(
                "Something went wrong while loading your profile.",
                "error"
            );
        } finally {
            setLoading(false);
        }
    }

    async function submit(e: React.FormEvent) {
        e.preventDefault();

        try {
            setSaving(true);
            setToastMessage(null);

            const result = await updateMyProfile({
                firstName: form.firstName.trim(),
                lastName: form.lastName.trim(),
                homeAddress: form.homeAddress.trim() || null,
            });

            showToast(
                result.message,
                result.success ? "success" : "error"
            );

            if (result.success && result.profile) {
                setProfile(result.profile);
                onProfileUpdated?.(result.profile);

                setForm({
                    firstName: result.profile.firstName,
                    lastName: result.profile.lastName,
                    homeAddress: result.profile.homeAddress ?? "",
                });
            }
        } catch {
            showToast(
                "Something went wrong while updating your profile.",
                "error"
            );
        } finally {
            setSaving(false);
        }
    }

    async function handleProfilePictureChange(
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

        try {
            setUploadingPicture(true);
            setToastMessage(null);

            const result =
                await uploadMyProfilePicture(file);

            showToast(
                result.message,
                result.success ? "success" : "error"
            );

            if (result.success && result.profile) {
                setProfile(result.profile);
                onProfileUpdated?.(result.profile);
            }
        } catch {
            showToast(
                "Something went wrong while uploading your profile picture.",
                "error"
            );
        } finally {
            setUploadingPicture(false);
            e.target.value = "";
        }
    }

    useEffect(() => {
        if (open) {
            loadProfile();
        }
    }, [open]);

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
                        <p>View and update your personal information.</p>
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
                        <>
                            <div className="profile-picture-section">
                                <div className="profile-picture-preview">
                                    {profilePictureSrc ? (
                                        <img
                                            src={profilePictureSrc}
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
                                    </p>

                                    <input
                                        ref={fileInputRef}
                                        type="file"
                                        accept="image/jpeg,image/png,image/webp"
                                        className="hidden-file-input"
                                        onChange={handleProfilePictureChange}
                                    />

                                    <button
                                        type="button"
                                        className="secondary-button"
                                        disabled={uploadingPicture}
                                        onClick={() =>
                                            fileInputRef.current?.click()
                                        }
                                    >
                                        {uploadingPicture
                                            ? "Uploading..."
                                            : "Change picture"}
                                    </button>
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

                            <form className="form" onSubmit={submit}>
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
                                        disabled={saving}
                                    >
                                        {saving ? "Saving..." : "Save changes"}
                                    </button>
                                </div>
                            </form>
                        </>
                    )}
                </div>
            </div>
        </div>
    );
}