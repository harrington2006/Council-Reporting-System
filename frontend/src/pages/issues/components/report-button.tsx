import { Plus } from "lucide-react";
import { Link } from "react-router";
import { Button } from "@/components/ui/button";

export default function ReportButton() {
  return (
    <Button nativeButton={false} render={<Link to="/issues/new" />}>
      <Plus data-icon="inline-start" />
      Report an issue
    </Button>
  );
}
