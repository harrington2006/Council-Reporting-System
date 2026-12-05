import type { FormEvent } from "react";
import { useAuth } from "@/auth/use-auth";

export type CouncilResponseFormValues = {
  response: string;
  responsible_organisation: string;
  next_action: string;
};

type CouncilResponseFormProps = {
  onSubmit: (values: CouncilResponseFormValues) => void | Promise<void>;
  disabled?: boolean;
};

export default function CouncilResponseForm({
  onSubmit,
  disabled = false,
}: CouncilResponseFormProps) {
  const { user } = useAuth();

  if (user?.role !== "council_officer") return null;

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    void onSubmit({
      response: String(values.get("response") ?? "").trim(),
      responsible_organisation: String(
        values.get("responsible_organisation") ?? "",
      ).trim(),
      next_action: String(values.get("next_action") ?? "").trim(),
    });
  }

  return (
    <section aria-labelledby="council-response-heading" className="space-y-4">
      <h2 id="council-response-heading" className="text-xl font-semibold">
        Record council response
      </h2>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-1">
          <label htmlFor="council-response" className="block font-medium">
            Response
          </label>
          <textarea
            id="council-response"
            name="response"
            rows={4}
            required
            disabled={disabled}
            className="w-full rounded-md border p-2"
          />
        </div>
        <div className="space-y-1">
          <label
            htmlFor="responsible-organisation"
            className="block font-medium"
          >
            Responsible organisation
          </label>
          <input
            id="responsible-organisation"
            name="responsible_organisation"
            type="text"
            required
            disabled={disabled}
            className="w-full rounded-md border p-2"
          />
        </div>
        <div className="space-y-1">
          <label htmlFor="next-action" className="block font-medium">
            Next action
          </label>
          <textarea
            id="next-action"
            name="next_action"
            rows={3}
            required
            disabled={disabled}
            className="w-full rounded-md border p-2"
          />
        </div>
        <button
          type="submit"
          disabled={disabled}
          className="rounded-md bg-primary px-4 py-2 text-primary-foreground disabled:opacity-50"
        >
          Save response
        </button>
      </form>
    </section>
  );
}
