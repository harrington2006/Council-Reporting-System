import type { ComponentProps } from "react";
import {
  Circle,
  CircleCheck,
  CircleDot,
  Clock,
  Lock,
  type LucideIcon,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { STATUS_LABELS } from "@/lib/constants/issues";
import type { IssueStatus } from "@/types";

type Style = {
  icon: LucideIcon;
  variant: ComponentProps<typeof Badge>["variant"];
};

// Status is always shown as text plus an icon, never by colour alone.
const STATUS_STYLE: Record<IssueStatus, Style> = {
  reported: { icon: Circle, variant: "secondary" },
  acknowledged: { icon: CircleDot, variant: "secondary" },
  in_progress: { icon: Clock, variant: "default" },
  resolved: { icon: CircleCheck, variant: "outline" },
  closed: { icon: Lock, variant: "outline" },
};

export default function StatusBadge({ status }: { status: IssueStatus }) {
  // The API's status is free text today, so an unknown value must not crash the page.
  const { icon: Icon, variant } = STATUS_STYLE[status] ?? {
    icon: Circle,
    variant: "outline",
  };

  return (
    <Badge variant={variant}>
      <Icon />
      {STATUS_LABELS[status] ?? status}
    </Badge>
  );
}
