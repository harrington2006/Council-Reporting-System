import { apiUrl } from "@/lib/api-url";
import { authHeaders } from "../auth/auth-api.ts";

export type ProposalInput = {
  title: string;
  category: string;
  location: string;
  summary: string;
  description: string;
  affected_who: string;
};

export type Proposal = ProposalInput & {
  proposal_id: number;
  user_id: number;
  created_at: string;
};

export async function submitProposal(proposal: ProposalInput): Promise<Proposal> {
  const response = await fetch(apiUrl('/api/proposals/'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...authHeaders() },
    body: JSON.stringify(proposal),
  });

  if (!response.ok) {
    throw new Error('Could not submit your proposal. Please check every field and try again.');
  }

  return response.json();
}
