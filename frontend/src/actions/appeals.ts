import { apiUrl } from "@/lib/api-url";
import { authHeaders } from "../auth/auth-api.ts";
import type { IssueCategory } from "@/types";

export type AppealStatus = "pending" | "accepted" | "rejected";
// "accepted" overturns the decision; "rejected" upholds it.
export type AppealOutcome = Exclude<AppealStatus, "pending">;

export type Appeal = {
  appeal_id: number;
  user_id: number;
  issue_id: number;
  decision_id: number | null;
  reason: string;
  status: AppealStatus;
  created_at: string;
  reviewed_by: number | null;
  outcome_note: string | null;
  reviewed_at: string | null;
};

export type ModerationDecision = {
  decision_id: number;
  moderator_id: number;
  issue_id: number | null;
  post_id: number | null;
  rule_number: number;
  reason: string;
  created_at: string;
};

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
  const response = await fetch(apiUrl("/api/issues/removed"), {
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
  const response = await fetch(apiUrl("/api/moderation/appeals"), {
    method: "POST",
    headers: { "Content-Type": "application/json", ...authHeaders() },
    body: JSON.stringify({ decision_id: decisionId, reason }),
  });
  if (!response.ok) {
    throw new Error(await errorMessage(response, "Could not submit the appeal."));
  }
  return response.json();
}

export async function getAppeals(signal?: AbortSignal): Promise<Appeal[]> {
  const response = await fetch(apiUrl("/api/moderation/appeals"), {
    headers: authHeaders(),
    signal,
  });
  if (!response.ok) {
    throw new Error(await errorMessage(response, "Could not load appeals."));
  }
  return response.json();
}

export async function getModerationDecisions(
  signal?: AbortSignal,
): Promise<ModerationDecision[]> {
  const response = await fetch(apiUrl("/api/moderation/decisions"), {
    headers: authHeaders(),
    signal,
  });
  if (!response.ok) {
    throw new Error(
      await errorMessage(response, "Could not load moderation decisions."),
    );
  }
  return response.json();
}

export async function reviewAppeal(
  appealId: number,
  outcome: AppealOutcome,
  note: string,
): Promise<{ appeal_id: number; status: AppealOutcome }> {
  const response = await fetch(apiUrl(`/api/moderation/appeals/${appealId}`), {
    method: "PATCH",
    headers: { "Content-Type": "application/json", ...authHeaders() },
    body: JSON.stringify({ outcome, note }),
  });
  if (!response.ok) {
    throw new Error(await errorMessage(response, "Could not review the appeal."));
  }
  return response.json();
}
