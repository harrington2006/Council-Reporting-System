import type { ReactNode } from "react";
import { Building2 } from "lucide-react";
import { Link } from "react-router";

type AuthShellProps = {
  eyebrow: string;
  heading: string;
  blurb: string;
  children: ReactNode; // the form side
};

// Shared split layout for sign-in and sign-up: brand panel left, form right.
export default function AuthShell({
  eyebrow,
  heading,
  blurb,
  children,
}: AuthShellProps) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-muted/40 px-4 py-10">
      <div className="grid w-full max-w-5xl overflow-hidden rounded-2xl border bg-card shadow-sm lg:grid-cols-[1.1fr_0.9fr]">
        {/* Brand panel: hidden on small screens so the form comes first */}
        <section className="hidden flex-col justify-between bg-primary p-12 text-primary-foreground lg:flex">
          <Link
            to="/login"
            className="inline-flex w-fit items-center gap-2.5 font-semibold"
          >
            <span className="flex size-9 items-center justify-center rounded-lg bg-primary-foreground/15">
              <Building2 className="size-5" />
            </span>
            CIVICLENS
          </Link>
          <div className="my-12 max-w-md">
            <p className="text-sm font-medium text-primary-foreground/75">
              {eyebrow}
            </p>
            <h1 className="mt-3 text-5xl font-semibold tracking-tight">
              {heading}
            </h1>
            <p className="mt-5 max-w-sm text-base leading-7 text-primary-foreground/80">
              {blurb}
            </p>
          </div>
          <p className="text-sm text-primary-foreground/65">
            A fictional community service prototype for Millbrook.
          </p>
        </section>

        <section className="p-6 sm:p-10">{children}</section>
      </div>
    </main>
  );
}
