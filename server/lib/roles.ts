export const USER_ROLES = ["user", "author", "admin"] as const;
export type UserRole = (typeof USER_ROLES)[number];
