import {
  Activity,
  FileText,
  Link2,
  MapPin,
  MessageSquareText,
  type LucideIcon,
} from "lucide-react";
import { Link } from "react-router";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { ROLE_LABELS } from "@/lib/constants/roles";
import type { IssueDetail, TimelineEvent } from "../mock-issue";
import { formatShortDateTime } from "../format";

function CardHeading({ icon: Icon, children }: { icon: LucideIcon; children: string }) {
  return (
    <CardTitle>
      <h2 className="inline-flex items-center gap-2">
        <Icon className="size-4.5 text-muted-foreground" aria-hidden />
        {children}
      </h2>
    </CardTitle>
  );
}

export function LocationCard({ issue }: { issue: IssueDetail }) {
  const { latitude: lat, longitude: lon } = issue;
  if (lat == null || lon == null) {
    return (
      <Card>
        <CardHeader>
          <CardHeading icon={MapPin}>Location</CardHeading>
          <CardDescription>{issue.locationLabel}</CardDescription>
        </CardHeader>
      </Card>
    );
  }
  const pad = 0.012;
  const bbox = [lon - pad * 1.6, lat - pad, lon + pad * 1.6, lat + pad].join(",");
  const src = `https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik&marker=${lat},${lon}`;

  return (
    <Card>
      <CardHeader>
        <CardHeading icon={MapPin}>Location</CardHeading>
        <CardDescription>{issue.locationLabel}</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-2">
        <iframe
          title={`Map showing ${issue.locationLabel}`}
          src={src}
          loading="lazy"
          className="h-52 w-full rounded-lg border-0 ring-1 ring-foreground/10"
        />
        <p className="text-xs text-muted-foreground">
          {lat.toFixed(5)}, {lon.toFixed(5)}
        </p>
      </CardContent>
    </Card>
  );
}

export function LinkedIssuesCard({ issue }: { issue: IssueDetail }) {
  return (
    <Card>
      <CardHeader>
        <CardHeading icon={MessageSquareText}>Linked issues</CardHeading>
        <CardDescription>Possible links are reviewed by a person.</CardDescription>
      </CardHeader>
      <CardContent>
        {issue.linkedIssues.length === 0 ? (
          <p className="text-muted-foreground">No linked issues yet.</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {issue.linkedIssues.map((link) => (
              <li key={link.id} className="flex flex-col gap-2 rounded-lg border p-3">
                <Badge variant="secondary">
                  {link.state === "confirmed" ? "Confirmed link" : "Possible link"}
                </Badge>
                <Link
                  to={`/issues-detail/${link.id}`}
                  className="w-fit font-medium text-primary underline underline-offset-4"
                >
                  {link.title}
                </Link>
                <p className="text-xs text-muted-foreground">{link.note}</p>
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}

const TIMELINE_ICONS: Record<TimelineEvent["kind"], LucideIcon> = {
  reported: FileText,
  duplicate_flagged: Link2,
  duplicate_confirmed: Link2,
  status: Activity,
  proposal: MessageSquareText,
  question: MessageSquareText,
  evidence: MessageSquareText,
  concern: MessageSquareText,
};

export function StatusTimelineCard({ issue }: { issue: IssueDetail }) {
  return (
    <Card>
      <CardHeader>
        <CardHeading icon={Activity}>Status timeline</CardHeading>
      </CardHeader>
      <CardContent>
        <ol className="relative flex flex-col gap-5 before:absolute before:top-3 before:bottom-3 before:left-3 before:w-px before:bg-border">
          {issue.timeline.map((event) => {
            const Icon = TIMELINE_ICONS[event.kind];
            return (
              <li key={event.id} className="relative flex gap-3">
                <span className="z-10 flex size-6 shrink-0 items-center justify-center rounded-full border bg-card text-muted-foreground">
                  <Icon className="size-3.5" aria-hidden />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <p className="font-medium">{event.title}</p>
                    <time
                      dateTime={event.createdAt}
                      className="shrink-0 rounded-full border px-2 py-0.5 text-xs"
                    >
                      {formatShortDateTime(event.createdAt)}
                    </time>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {event.actor} · {ROLE_LABELS[event.role]}
                  </p>
                  {event.note && (
                    <p className="mt-2 text-muted-foreground">{event.note}</p>
                  )}
                </div>
              </li>
            );
          })}
        </ol>
      </CardContent>
    </Card>
  );
}
