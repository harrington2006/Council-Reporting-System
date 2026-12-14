import { apiUrl } from "@/lib/api-url";
import type { IssueCategory, IssueStatus } from "@/types";

export type IssueSummary = {
  issue_id: number;
  user_id: number;
  category: IssueCategory;
  description: string;
  street_name: string;
  postcode: string;
  photo_path: string | null;
  status: IssueStatus;
  created_at: string;
};

// The API only filters by keyword (description match); an empty keyword returns everything.
export async function getIssues(keyword = ""): Promise<IssueSummary[]> {
  const params = new URLSearchParams();

  if (keyword.trim()) params.set("keyword", keyword.trim());

  const query = params.size ? `?${params.toString()}` : "";
  const url = apiUrl(`/api/issues/${query}`);

  try {
    const response = await fetch(url);

    if (!response.ok)
      throw new Error(`Could not load issues (HTTP ${response.status}).`);

    return await response.json();
  } catch (error) {
    throw new Error("Could not load issues.", { cause: error });
  }
}
