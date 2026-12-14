import { lazy, Suspense, type ComponentProps } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

// mapbox-gl is large, so it is only downloaded when a map is actually shown.
const IssueMap = lazy(() => import("./issue-map"));

export default function LazyIssueMap(props: ComponentProps<typeof IssueMap>) {
  return (
    <Suspense
      fallback={<Skeleton className={cn("h-64 w-full rounded-lg", props.className)} />}
    >
      <IssueMap {...props} />
    </Suspense>
  );
}
