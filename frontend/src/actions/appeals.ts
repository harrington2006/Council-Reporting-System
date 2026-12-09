import { authHeaders } from "../auth/auth-api.ts";
import type { IssueCategory } from "@/types";

export type AppealStatus = "pending" | "accepted" | "rejected";

export type RemovedIssueReport = {
  decision_id: number;
  issue_id: number;
  issue_title: string;
  description: string;
  category: IssueCategory;
  postcode: string;
  rule_number: number;
  moderator_comment: string;
  removed_at: string;
  appeal_id: number | null;
  appeal_status: AppealStatus | null;
  appeal_reason: string | null;
  appeal_outcome_note: string | null;
  appeal_created_at: string | null;
  appeal_reviewed_at: string | null;
};

async function errorMessage(response: Response, fallback: string) {
  const body: { detail?: unknown } | null = await response
    .json()
    .catch(() => null);
  return typeof body?.detail === "string" ? body.detail : fallback;
}

export async function getRemovedIssueReports(
  signal?: AbortSignal,
): Promise<RemovedIssueReport[]> {
  const response = await fetch("/api/issues/removed", {
    headers: authHeaders(),
    signal,
  });
  if (!response.ok) {
    throw new Error(
      await errorMessage(response, "Could not load removed issue reports."),
    );
  }
  return response.json();
}

export async function submitIssueAppeal(
  decisionId: number,
  reason: string,
): Promise<{ appeal_id: number }> {
  const response = await fetch("/api/moderation/appeals", {
    method: "POST",
    headers: { "Content-Type": "application/json", ...authHeaders() },
    body: JSON.stringify({ decision_id: decisionId, reason }),
  });
  if (!response.ok) {
    throw new Error(await errorMessage(response, "Could not submit the appeal."));
  }
  return response.json();
}
