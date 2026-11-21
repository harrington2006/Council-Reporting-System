import { type FormEvent, useState } from "react";
import { Link, useNavigate } from "react-router";
import { useAuth } from "../../auth/useAuth";

export default function SignUpPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [name, setName] = useState("");

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    login({ name, role: "resident" });
    navigate("/issues", { replace: true });
  };

  return (
    <main className="mx-auto max-w-sm px-6 py-12">
      <h1 className="mb-6 text-2xl font-semibold">Create your account</h1>
      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <label>
          Name
          <input className="mt-1 block w-full border p-2" value={name} onChange={(event) => setName(event.target.value)} required />
        </label>
        <button type="submit" className="border px-4 py-2">Create account</button>
      </form>
      <p className="mt-4">Already have an account? <Link to="/login">Log in</Link></p>
    </main>
  );
}
