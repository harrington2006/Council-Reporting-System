import { apiUrl } from "@/lib/api-url";
import { authHeaders } from "@/auth/auth-api";
import type { IssueSummary } from "@/lib/data/issues";

async function errorMessage(response: Response, fallback: string) {
  const body: { detail?: unknown } | null = await response
    .json()
    .catch(() => null);
  return typeof body?.detail === "string" ? body.detail : fallback;
}

export async function getModerationQueue(
  signal?: AbortSignal,
): Promise<IssueSummary[]> {
  const response = await fetch(apiUrl("/api/moderation/queue"), {
    headers: authHeaders(),
    signal,
  });
  if (!response.ok) {
    throw new Error(
      await errorMessage(response, "Could not load reports for review."),
    );
  }
  return response.json();
}

export async function markIssueCompliant(
  issueId: number,
): Promise<{ issue_id: number; status: "compliant" }> {
  const response = await fetch(apiUrl("/api/moderation/reviews"), {
    method: "POST",
    headers: { "Content-Type": "application/json", ...authHeaders() },
    body: JSON.stringify({ issue_id: issueId }),
  });
  if (!response.ok) {
    throw new Error(
      await errorMessage(response, "Could not record the moderation review."),
    );
  }
  return response.json();
}
