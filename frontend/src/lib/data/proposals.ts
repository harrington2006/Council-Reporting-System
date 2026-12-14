import { apiUrl } from "@/lib/api-url";
export type Proposal = {
  proposal_id: number;
  user_id: number;
  title: string;
  category: string;
  location: string;
  summary: string;
  description: string;
  affected_who: string;
  file_path: string | null;
  created_at: string;
};

export async function searchProposals(keyword?: string): Promise<Proposal[]> {
  const query = keyword === undefined ? "" : `?${new URLSearchParams({ keyword })}`;
  const response = await fetch(apiUrl(`/api/proposals/${query}`));

  if (!response.ok) {
    throw new Error("Could not search proposals. Please try again.");
  }

  return response.json();
}
