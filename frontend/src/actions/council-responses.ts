import { authHeaders } from "../auth/auth-api.ts";

export type CouncilResponseInput = {
  response: string;
  responsible_organisation: string;
  next_action: string;
};

export type CouncilResponse = CouncilResponseInput & {
  response_id: number;
  issue_id: number;
  user_id: number;
  created_at: string;
};

export async function submitCouncilResponse(
  issueId: string,
  details: CouncilResponseInput,
): Promise<CouncilResponse> {
  const response = await fetch(`/api/issues/${issueId}/responses`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...authHeaders() },
    body: JSON.stringify(details),
  });

  if (!response.ok) {
    throw new Error("Could not save the response. Please check every field and try again.");
  }

  return response.json();
}
