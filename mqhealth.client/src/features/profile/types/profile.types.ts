export interface Profile {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
    homeAddress?: string | null;
    profilePictureUrl?: string | null;
    role: string;
    status: string;
    createdAt: string;
    updatedAt: string;
}

export interface ProfileResponse {
    success: boolean;
    message: string;
    profile?: Profile;
    code?: number;
    errors?: string[];
}

export interface UpdateProfileRequest {
    firstName: string;
    lastName: string;
    homeAddress?: string | null;
}

export interface UpdateProfileSettingsRequest {
    firstName: string;
    lastName: string;
    homeAddress?: string | null;
    profilePictureFile?: File | null;
    currentPassword?: string;
    newPassword?: string;
    confirmPassword?: string;
}

export interface ChangePasswordRequest {
    currentPassword: string;
    newPassword: string;
    confirmPassword: string;
}

export interface MessageResponse {
    success: boolean;
    message: string;
    code?: number;
    errors?: string[];
}