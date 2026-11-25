import type { Role } from "@/types";

export const ROLE_LABELS: Record<Role, string> = {
  resident: "Resident",
  moderator: "Moderator",
  officer: "Council officer",
  admin: "Administrator",
};

// Each user has exactly one role, so "X_OR_Y" means the user's role is X or Y.
export const ALL_ROLES: readonly Role[] = [
  "resident",
  "moderator",
  "officer",
  "admin",
];
export const RESIDENT_ONLY: readonly Role[] = ["resident"];
export const RESIDENT_OR_ADMIN: readonly Role[] = ["resident", "admin"];
export const MODERATOR_OR_ADMIN: readonly Role[] = ["moderator", "admin"];
export const MODERATOR_OR_OFFICER_OR_ADMIN: readonly Role[] = [
  "moderator",
  "officer",
  "admin",
];
export const ADMIN_ONLY: readonly Role[] = ["admin"];
