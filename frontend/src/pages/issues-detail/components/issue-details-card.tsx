import { Image as ImageIcon } from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { IssueDetail } from "../mock-issue";
import { formatLongDate } from "../format";

export default function IssueDetailsCard({ issue }: { issue: IssueDetail }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2>Issue details</h2>
        </CardTitle>
        <CardDescription>
          Reported {formatLongDate(issue.createdAt)} by {issue.reportedBy}
        </CardDescription>
      </CardHeader>

      <CardContent className="flex flex-col gap-5">
        <section className="flex flex-col gap-2">
          <h3 className="font-semibold">What is happening?</h3>
          <p className="leading-relaxed text-muted-foreground">
            {issue.description}
          </p>
        </section>

        <section className="rounded-lg bg-muted/60 p-4">
          <h3 className="font-semibold">What would help?</h3>
          <p className="mt-1 text-muted-foreground">{issue.whatWouldHelp}</p>
        </section>

        <section className="flex flex-col gap-3">
          <h3 className="inline-flex items-center gap-2 font-semibold">
            <ImageIcon className="size-4 text-muted-foreground" aria-hidden />
            Photos ({issue.photos.length})
          </h3>
          {issue.photos.length === 0 ? (
            <p className="text-muted-foreground">No photos were added.</p>
          ) : (
            <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {issue.photos.map((photo) => (
                <li
                  key={photo.id}
                  className="flex aspect-square flex-col items-center justify-center gap-2 overflow-hidden rounded-lg bg-linear-to-br from-muted to-muted-foreground/20 p-3 text-center text-xs text-muted-foreground ring-1 ring-foreground/10"
                >
                  {photo.url ? (
                    <img
                      src={photo.url}
                      alt={photo.caption}
                      className="size-full object-cover"
                    />
                  ) : (
                    <>
                      <ImageIcon className="size-6" aria-hidden />
                      {photo.caption}
                    </>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>
      </CardContent>
    </Card>
  );
}
