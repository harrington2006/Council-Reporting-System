export type Report = {
  issue_id: number;
  category: string;
  description: string;
  street_name: string;
  postcode: string;
  status: string;
};

export async function searchReports(keyword?: string): Promise<Report[]> {
  const query = keyword === undefined ? '' : `?${new URLSearchParams({ keyword })}`;
  const response = await fetch(`/api/issues/${query}`);

  if (!response.ok) {
    throw new Error('Could not search reports. Please try again.');
  }

  return response.json();
}
