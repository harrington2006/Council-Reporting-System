// Same names as the backend's account_type.
export type Role =
  | "resident"
  | "moderator"
  | "council_officer"
  | "administrator";

//TODO: add more category and possibly generalise them
export type IssueCategory = "pothole" | "lighting" | "litter" | "other";

export type IssueStatus =
  | "reported"
  | "acknowledged"
  | "in_progress"
  | "resolved"
  | "closed";
