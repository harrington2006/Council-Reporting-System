import { zodResolver } from "@hookform/resolvers/zod";
import {
  Building2,
  Briefcase,
  ShieldCheck,
  Users,
  type LucideIcon,
} from "lucide-react";
import { useForm } from "react-hook-form";
import { Link, useLocation, useNavigate } from "react-router";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import AuthShell from "../auth-shell";
import { useAuth } from "@/auth/useAuth";
import type { AuthUser } from "@/auth/authContext";

type DemoUser = AuthUser & { label: string; email: string; icon: LucideIcon };

//TODO: Demo stand-ins until real login exists. Names match the mock data.
const DEMO_USERS: DemoUser[] = [
  {
    name: "Sam Resident",
    role: "resident",
    label: "Resident",
    email: "sam@civiclens.local",
    icon: Users,
  },
  {
    name: "Maya Moderator",
    role: "moderator",
    label: "Moderator",
    email: "maya@civiclens.local",
    icon: ShieldCheck,
  },
  {
    name: "Jo Officer",
    role: "officer",
    label: "Council officer",
    email: "jo@civiclens.local",
    icon: Briefcase,
  },
  {
    name: "Priya Admin",
    role: "admin",
    label: "Administrator",
    email: "priya@civiclens.local",
    icon: Building2,
  },
];

const schema = z.object({
  email: z.email("Enter a valid email address."),
  password: z.string().min(1, "Enter your password."),
});
type FormValues = z.infer<typeof schema>;

export default function SignInPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm<FormValues>({ resolver: zodResolver(schema) });

  // RequireAuth sends the page the user tried to open;
  const from = location.state?.from?.pathname ?? "/issues";

  // TODO: delete later once real auth in implemented
  const signInAs = ({ name, role }: AuthUser) => {
    login({ name, role });
    navigate(from, { replace: true });
  };

  //TODO: Replace with a FastAPI call when real login exists.
  const onSubmit = ({ email }: FormValues) => {
    const match = DEMO_USERS.find((user) => user.email === email.toLowerCase());
    if (!match) {
      setError("email", {
        message: "No demo account with that email. Use a demo role below.",
      });
      return;
    }
    signInAs(match);
  };

  /* 
    const onSubmit = async ({ email, password }: FormValues) => {
      try {
        await login(email, password);
        navigate(from, { replace: true });
      } catch {
        TODO: show the API's error message (401 vs network failure)
        setError("root", { message: "Check your email and password." });
      }
    };
  */

  return (
    <AuthShell
      eyebrow="A clearer view of your community"
      heading="Local issues, followed through."
      blurb="Report what needs attention, add context with your neighbours, and follow the response from your council."
    >
      <h2 className="text-2xl font-semibold">Welcome back</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Sign in to continue to your community dashboard.
      </p>

      <form
        onSubmit={handleSubmit(onSubmit)}
        className="mt-6 flex flex-col gap-4"
        noValidate
      >
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="email">Email address</Label>
          <Input
            id="email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            aria-invalid={!!errors.email}
            {...register("email")}
          />
          {errors.email && (
            <p className="text-sm text-destructive">{errors.email.message}</p>
          )}
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="password">Password</Label>
          <Input
            id="password"
            type="password"
            autoComplete="current-password"
            aria-invalid={!!errors.password}
            {...register("password")}
          />
          {errors.password && (
            <p className="text-sm text-destructive">
              {errors.password.message}
            </p>
          )}
        </div>
        <Button type="submit">Sign in</Button>
      </form>

      <div className="my-6 flex items-center gap-3 text-xs text-muted-foreground">
        <span className="h-px flex-1 bg-border" />
        DEMO ACCESS
        <span className="h-px flex-1 bg-border" />
      </div>

      <p className="mb-3 text-sm text-muted-foreground">
        Choose a role to explore its tools and permissions.
      </p>
      <div className="grid gap-2 sm:grid-cols-2">
        {DEMO_USERS.map((user: DemoUser) => (
          <Button
            key={user.role}
            type="button"
            variant="outline"
            className="h-auto justify-start gap-3 px-3 py-2.5 text-left"
            onClick={() => signInAs(user)}
          >
            <span className="flex size-8 shrink-0 items-center justify-center rounded-md bg-muted">
              <user.icon className="size-4" />
            </span>
            <span className="min-w-0">
              <span className="block text-sm font-medium">{user.label}</span>
              <span className="block truncate text-xs font-normal text-muted-foreground">
                {user.email}
              </span>
            </span>
          </Button>
        ))}
      </div>

      <p className="mt-6 text-center text-sm text-muted-foreground">
        New to CIVICLENS?{" "}
        <Link
          to="/register"
          className="font-medium text-primary underline-offset-4 hover:underline"
        >
          Create an account
        </Link>
      </p>
    </AuthShell>
  );
}
