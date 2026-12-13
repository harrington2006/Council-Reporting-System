import { authHeaders } from "../auth/auth-api.ts";
import type { IssueStatus } from "@/types";

export type StatusUpdate = {
  issue_id: number;
  status: IssueStatus;
};

export async function updateIssueStatus(
  issueId: string,
  status: IssueStatus,
): Promise<StatusUpdate> {
  const response = await fetch(`/api/issues/${issueId}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json", ...authHeaders() },
    body: JSON.stringify({ status }),
  });

  if (!response.ok) {
    throw new Error("Could not update the status. Please try again.");
  }

  return response.json();
}
