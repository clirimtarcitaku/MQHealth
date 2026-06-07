export const UserRole = {
    Admin: 0,
    Doctor: 1,
    Patient: 2,
} as const;

export type UserRole =
    typeof UserRole[keyof typeof UserRole];