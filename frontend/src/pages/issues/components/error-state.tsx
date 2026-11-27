import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export default function ErrorState({ onRetry }: { onRetry: () => void }) {
  return (
    <Card>
      <CardContent
        className="flex flex-col items-center gap-3 py-8 text-center"
        role="alert"
      >
        <p className="text-sm text-muted-foreground">
          Could not load issues. Please try again.
        </p>
        <Button variant="outline" onClick={onRetry}>
          Try again
        </Button>
      </CardContent>
    </Card>
  );
}
