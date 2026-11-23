import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { listIssues } from "../../api/issues";
import { useDebouncedValue } from "../../lib/use-debounced-value";

export function useIssues(keyword: string) {
  const debounced = useDebouncedValue(keyword.trim(), 300);

  return useQuery({
    queryKey: ["issues", debounced],
    queryFn: () => listIssues(debounced),
    placeholderData: keepPreviousData,
  });
}
