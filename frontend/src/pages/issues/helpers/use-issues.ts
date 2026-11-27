import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { listIssues } from "@/lib/data/issues";
import { useDebouncedValue } from "@/hooks/use-debounced-value";

export function useIssues(keyword: string) {
  const debounced = useDebouncedValue(keyword.trim(), 300);

  return useQuery({
    queryKey: ["issues", debounced],
    queryFn: () => listIssues(debounced),
    placeholderData: keepPreviousData,
  });
}
