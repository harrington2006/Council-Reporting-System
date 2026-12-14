import { apiUrl } from "@/lib/api-url";
import { authHeaders } from "../auth/auth-api.ts";

export type DuplicateStatus = "pending" | "confirmed" | "rejected";
// "confirmed" links the two issues; "rejected" says they are different.
export type DuplicateOutcome = Exclude<DuplicateStatus, "pending">;

export type DuplicateFlag = {
  flag_id: number;
  issue_id: number;
  duplicate_of: number;
  reason: string;
  status: DuplicateStatus;
  created_at: string;
  flagged_by: string;
  issue_street: string;
  issue_description: string;
  original_street: string;
  original_description: string;
};

async function errorMessage(response: Response, fallback: string) {
  const body: { detail?: unknown } | null = await response
    .json()
    .catch(() => null);
  return typeof body?.detail === "string" ? body.detail : fallback;
}

export async function flagDuplicate(
  issueId: number,
  duplicateOf: number,
  reason: string,
): Promise<{ flag_id: number; status: DuplicateStatus }> {
  const response = await fetch(apiUrl("/api/duplicates/"), {
    method: "POST",
    headers: { "Content-Type": "application/json", ...authHeaders() },
    body: JSON.stringify({ issue_id: issueId, duplicate_of: duplicateOf, reason }),
  });
  if (response.status === 409) {
    throw new Error("These issues have already been flagged as duplicates.");
  }
  if (!response.ok) {
    throw new Error(
      await errorMessage(response, "Could not flag the possible duplicate."),
    );
  }
  return response.json();
}

export async function getDuplicateFlags(
  signal?: AbortSignal,
): Promise<DuplicateFlag[]> {
  const response = await fetch(apiUrl("/api/duplicates/"), {
    headers: authHeaders(),
    signal,
  });
  if (!response.ok) {
    throw new Error(
      await errorMessage(response, "Could not load possible duplicates."),
    );
  }
  return response.json();
}

export async function reviewDuplicate(
  flagId: number,
  outcome: DuplicateOutcome,
): Promise<{ flag_id: number; status: DuplicateOutcome }> {
  const response = await fetch(apiUrl(`/api/duplicates/${flagId}`), {
    method: "PATCH",
    headers: { "Content-Type": "application/json", ...authHeaders() },
    body: JSON.stringify({ outcome }),
  });
  if (!response.ok) {
    throw new Error(
      await errorMessage(response, "Could not review the possible duplicate."),
    );
  }
  return response.json();
}
