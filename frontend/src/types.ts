export type Role = "resident" | "moderator" | "officer" | "admin";

export type IssueCategory = "pothole" | "lighting" | "litter" | "other";
// The API only emits reported, in_progress and resolved today; the rest come from the agreed workflow.
export type IssueStatus =
  | "reported"
  | "acknowledged"
  | "in_progress"
  | "resolved"
  | "closed";
