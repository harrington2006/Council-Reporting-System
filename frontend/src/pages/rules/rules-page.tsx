import {
  CircleAlert,
  FileWarning,
  LockKeyhole,
  ShieldCheck,
  UserRoundX,
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";

const rules = [
  {
    number: "01",
    title: "Protect personal information",
    description:
      "Do not share addresses, phone numbers, identification details, or other private information unless it is directly relevant and safe to share.",
    icon: LockKeyhole,
  },
  {
    number: "02",
    title: "Be yourself",
    description:
      "Do not impersonate another resident, council member, public official, or organization.",
    icon: UserRoundX,
  },
  {
    number: "03",
    title: "Keep the platform lawful",
    description:
      "Do not upload or post illegal content, including material that promotes unlawful activity or infringes someone else's rights.",
    icon: ShieldCheck,
  },
  {
    number: "04",
    title: "Share accurate information",
    description:
      "Do not post misleading, fabricated, or intentionally deceptive content. Clearly distinguish facts, opinions, and unverified reports.",
    icon: FileWarning,
  },
];

export default function RulesPage() {
  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-col gap-2">
        <p className="text-xs font-semibold uppercase tracking-widest text-primary">
          Community standards
        </p>
        <h1 className="text-3xl font-semibold tracking-tight">
          Rules everyone must follow
        </h1>
        <p className="max-w-3xl text-muted-foreground">
          These guidelines help keep Civiclens respectful, trustworthy, and
          useful for everyone in Millbrook.
        </p>
      </header>

      <Card className="border-primary/15 bg-primary/5">
        <CardContent className="flex items-start gap-3 py-5">
          <span className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <ShieldCheck className="size-5" />
          </span>
          <div>
            <h2 className="font-semibold">A safe space for civic discussion</h2>
            <p className="mt-1 max-w-3xl text-sm text-muted-foreground">
              Use the platform responsibly, engage in good faith, and help
              protect the privacy and dignity of other community members.
            </p>
          </div>
        </CardContent>
      </Card>

      <div className="grid gap-4 md:grid-cols-2">
        {rules.map(({ number, title, description, icon: Icon }) => (
          <Card key={number}>
            <CardContent className="flex h-full gap-4 py-5">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-muted text-primary">
                <Icon className="size-5" />
              </span>
              <div className="min-w-0">
                <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
                  Rule {number}
                </p>
                <h2 className="mt-1 text-base font-semibold">{title}</h2>
                <p className="mt-2 text-sm leading-6 text-muted-foreground">
                  {description}
                </p>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      <Card>
        <CardContent className="flex items-start gap-3 py-5">
          <CircleAlert className="mt-0.5 size-5 shrink-0 text-amber-600" />
          <div>
            <h2 className="font-medium">Concerned about a post or report?</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Use the platform's moderation tools to report content that may
              violate these rules. Reports are reviewed by authorized
              moderators.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
