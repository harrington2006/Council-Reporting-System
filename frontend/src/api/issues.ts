import type { IssueCategory, IssueStatus } from "../types";

// One row of GET /api/issues/ (a raw database row for now).
export type IssueSummary = {
  issue_id: number;
  user_id: number;
  category: IssueCategory;
  description: string;
  street_name: string;
  postcode: string;
  photo_path: string | null;
  status: IssueStatus;
  created_at: string; // SQLite UTC timestamp, see lib/format.ts
};

// The API only filters by keyword (description match); an empty keyword returns everything.
export async function listIssues(keyword = ""): Promise<IssueSummary[]> {
  const query = keyword ? `?${new URLSearchParams({ keyword })}` : "";
  const response = await fetch(`/api/issues/${query}`);
  if (!response.ok) throw new Error("Could not load issues.");
  return response.json();
}
