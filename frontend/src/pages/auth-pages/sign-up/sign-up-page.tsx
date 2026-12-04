import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Link, useNavigate } from "react-router";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/auth/use-auth";
import { signUpSchema, type SignUpFormValues } from "@/lib/validations/auth";
import AuthShell from "@/pages/auth-pages/auth-shell";

export default function SignUpPage() {
  const { register: createAccount } = useAuth();
  const navigate = useNavigate();
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<SignUpFormValues>({ resolver: zodResolver(signUpSchema) });

  // Creates the account, then logs in. The server always makes self-registered users residents.
  const onSubmit = async (details: SignUpFormValues) => {
    try {
      await createAccount(details);
      navigate("/issues", { replace: true });
    } catch (error) {
      setError("root", { message: (error as Error).message });
    }
  };

  return (
    <AuthShell
      eyebrow="Your voice, close to home"
      heading="Make local change visible."
      blurb="Join your neighbours to surface issues, share useful context, and see how they are being addressed."
    >
      <h2 className="text-2xl font-semibold">Create your account</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Resident accounts can report and discuss community issues.
      </p>

      <form
        onSubmit={handleSubmit(onSubmit)}
        className="mt-6 flex flex-col gap-4"
        noValidate
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="first_name">First name</Label>
            <Input
              id="first_name"
              autoComplete="given-name"
              aria-invalid={!!errors.first_name}
              {...register("first_name")}
            />
            {errors.first_name && (
              <p className="text-sm text-destructive">
                {errors.first_name.message}
              </p>
            )}
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="surname">Surname</Label>
            <Input
              id="surname"
              autoComplete="family-name"
              aria-invalid={!!errors.surname}
              {...register("surname")}
            />
            {errors.surname && (
              <p className="text-sm text-destructive">
                {errors.surname.message}
              </p>
            )}
          </div>
        </div>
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
            autoComplete="new-password"
            aria-invalid={!!errors.password}
            {...register("password")}
          />
          {errors.password ? (
            <p className="text-sm text-destructive">
              {errors.password.message}
            </p>
          ) : (
            <p className="text-sm text-muted-foreground">
              Use at least 8 characters.
            </p>
          )}
        </div>
        {errors.root && (
          <p role="alert" className="text-sm text-destructive">
            {errors.root.message}
          </p>
        )}
        <Button type="submit" disabled={isSubmitting}>
          Create resident account
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-muted-foreground">
        Already registered?{" "}
        <Link
          to="/login"
          className="font-medium text-primary underline-offset-4 hover:underline"
        >
          Sign in
        </Link>
      </p>
    </AuthShell>
  );
}
