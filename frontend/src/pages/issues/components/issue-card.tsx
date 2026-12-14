import { useState } from "react";
import { CalendarDays, ChevronRight, ImageOff, MapPin } from "lucide-react";
import { Link } from "react-router";
import StatusBadge from "@/components/status-badge";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { CATEGORY_LABELS } from "@/lib/constants/issues";
import type { IssueSummary } from "@/lib/data/issues";
import { formatDate } from "@/lib/format";
import { apiUrl } from "@/lib/api-url";

export default function IssueCard({ issue }: { issue: IssueSummary }) {
    return (
        <Card className="group relative transition-shadow hover:shadow-md has-[a:focus-visible]:outline-2 has-[a:focus-visible]:outline-ring">
            <CardContent className="flex flex-col gap-4 sm:flex-row sm:items-center">
                <IssueThumbnail url={issue.photo_path} />

                <div className="min-w-0 flex-1">
                    <div className="mb-2 flex flex-wrap items-center gap-2">
                        <Badge variant="outline">
                            {CATEGORY_LABELS[issue.category] ?? issue.category}
                        </Badge>
                        <StatusBadge status={issue.status} />
                    </div>

                    <h2 className="text-base font-semibold leading-snug tracking-tight group-hover:text-primary">
                        {/* after:inset-0 stretches this link over the whole card: one tab stop, whole card clickable */}
                        <Link
                            to={`/issues-detail/${issue.issue_id}`}
                            className="after:absolute after:inset-0 focus-visible:outline-none"
                        >
                            {issue.street_name}
                        </Link>
                    </h2>

                    <p className="mt-1 line-clamp-2 text-sm text-muted-foreground">
                        {issue.description}
                    </p>

                    <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
                        <span className="inline-flex items-center gap-1">
                            <CalendarDays className="size-3.5" />
                            {formatDate(issue.created_at)}
                        </span>
                        <span className="inline-flex items-center gap-1">
                            <MapPin className="size-3.5" />
                            {issue.postcode}
                        </span>
                    </div>
                </div>

                {/* Visual cue only; the stretched link above handles the click */}
                <span
                    aria-hidden
                    className="hidden shrink-0 items-center gap-1 text-sm font-medium sm:inline-flex"
                >
                    View issue
                    <ChevronRight className="size-4" />
                </span>
            </CardContent>
        </Card>
    );
}

function IssueThumbnail({ url }: { url: string | null }) {
    const [failed, setFailed] = useState(false);

    return (
        <div className="flex h-32 w-full shrink-0 items-center justify-center overflow-hidden rounded-md bg-muted text-muted-foreground sm:h-24 sm:w-36">
            {url && !failed ? (
                // Decorative: the link text already names the issue
                <img
                    src={
                        url.startsWith("http")
                            ? url
                            : apiUrl(`/${url.replace(/^\/+/, "")}`)
                    }
                    alt=""
                    loading="lazy"
                    onError={() => setFailed(true)}
                    className="size-full object-cover"
                />
            ) : (
                <ImageOff className="size-5" aria-hidden />
            )}
        </div>
    );
}
