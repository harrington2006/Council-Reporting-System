import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { getIssues } from "@/lib/data/issues";
import { useDebouncedValue } from "@/hooks/use-debounced-value";

// Only the keyword goes to the server, debounced so typing doesn't fire a request per key.
export function useIssues(keyword: string) {
  const query = useDebouncedValue(keyword.trim(), 300);

  return useQuery({
    queryKey: ["issues", query],
    queryFn: () => getIssues(query),
    placeholderData: keepPreviousData,
  });
}
