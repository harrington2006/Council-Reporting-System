import { useState } from "react";
import { Landmark } from "lucide-react";
import {
  getCouncilResponses,
  submitCouncilResponse,
  type CouncilResponseRecord,
} from "@/actions/council-responses";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import CouncilResponseForm, {
  type CouncilResponseFormValues,
} from "@/pages/issue-detail/components/council-response-form";
import { formatShortDateTime } from "../format";

export default function CouncilResponsesCard({
  initial,
  issueId,
}: {
  initial: CouncilResponseRecord[];
  issueId: string;
}) {
  const [responses, setResponses] = useState(initial);
  const [submitting, setSubmitting] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");

  async function saveResponse(values: CouncilResponseFormValues) {
    if (submitting) return;
    setSubmitting(true);
    setSaved(false);
    setError("");
    try {
      await submitCouncilResponse(issueId, values);
      setResponses(await getCouncilResponses(issueId));
      setSaved(true);
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : "Could not save the response. Please try again.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h2 className="inline-flex items-center gap-2">
            <Landmark className="size-4.5 text-muted-foreground" aria-hidden />
            Council responses
          </h2>
        </CardTitle>
      </CardHeader>

      <CardContent className="flex flex-col gap-4">
        {responses.length === 0 ? (
          <p className="text-muted-foreground">
            No council responses have been recorded for this issue yet.
          </p>
        ) : (
          <ul aria-label="Council responses" className="flex flex-col gap-3">
            {responses.map((response) => {
              const createdAt = response.created_at.replace(" ", "T");
              return (
                <li key={response.response_id} className="rounded-lg border p-4">
                  <p className="whitespace-pre-wrap wrap-break-word">
                    {response.response}
                  </p>
                  <dl className="mt-3 grid gap-1 text-sm sm:grid-cols-[auto_1fr] sm:gap-x-3">
                    <dt className="font-medium">Responsible organisation</dt>
                    <dd>{response.responsible_organisation}</dd>
                    <dt className="font-medium">Next action</dt>
                    <dd className="whitespace-pre-wrap wrap-break-word">
                      {response.next_action}
                    </dd>
                  </dl>
                  <time
                    dateTime={createdAt}
                    className="mt-2 block text-xs text-muted-foreground"
                  >
                    {formatShortDateTime(createdAt)}
                  </time>
                </li>
              );
            })}
          </ul>
        )}

        <CouncilResponseForm onSubmit={saveResponse} disabled={submitting} />
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
        {saved && <p role="status">Response saved.</p>}
      </CardContent>
    </Card>
  );
}
