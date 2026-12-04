import type { Role } from "@/types";

export const ROLE_LABELS: Record<Role, string> = {
  resident: "Resident",
  moderator: "Moderator",
  council_officer: "Council officer",
  administrator: "Administrator",
};

// Each user has exactly one role, so "X_OR_Y" means the user's role is X or Y.
export const ALL_ROLES: readonly Role[] = [
  "resident",
  "moderator",
  "council_officer",
  "administrator",
];
export const RESIDENT_ONLY: readonly Role[] = ["resident"];
export const RESIDENT_OR_MODERATOR_OR_ADMIN: readonly Role[] = [
  "resident",
  "moderator",
  "administrator",
];
export const MODERATOR_OR_ADMIN: readonly Role[] = [
  "moderator",
  "administrator",
];
export const MODERATOR_OR_OFFICER_OR_ADMIN: readonly Role[] = [
  "moderator",
  "council_officer",
  "administrator",
];
export const ADMIN_ONLY: readonly Role[] = ["administrator"];
