import { Plus } from "lucide-react";
import ReportIssueDialog from "@/components/report-issue-dialog";
import { Button } from "@/components/ui/button";

export default function ReportButton() {
  return (
    <ReportIssueDialog
      trigger={
        <Button>
          <Plus data-icon="inline-start" />
          Report an issue
        </Button>
      }
    />
  );
}
