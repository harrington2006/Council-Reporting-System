export type Role = "resident" | "moderator" | "officer" | "admin";

//TODO: add more category and possibly generalise them
export type IssueCategory = "pothole" | "lighting" | "litter" | "other";

export type IssueStatus =
  | "reported"
  | "acknowledged"
  | "in_progress"
  | "resolved"
  | "closed";
