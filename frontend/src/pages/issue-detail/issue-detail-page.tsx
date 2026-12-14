import { apiUrl } from "@/lib/api-url";
import { useEffect, useState, type FormEvent } from "react";
import { Link, useParams } from "react-router";
import { authHeaders } from "@/auth/auth-api";
import {
  getCouncilResponses,
  submitCouncilResponse,
  type CouncilResponseRecord,
} from "@/actions/council-responses";
import { useAuth } from "@/auth/use-auth";
import CouncilResponseForm, {
  type CouncilResponseFormValues,
} from "./components/council-response-form";

const postTypes = ["proposal", "question", "evidence", "concern"] as const;

type DiscussionPost = {
  post_id: number;
  post_type: (typeof postTypes)[number];
  text: string;
};

export default function IssueDetailPage() {
  const { issueId } = useParams();
  if (!issueId || !/^[1-9]\d*$/.test(issueId)) {
    return <p role="alert">Issue not found.</p>;
  }
  return <IssueDiscussion key={issueId} issueId={issueId} />;
}

function IssueDiscussion({ issueId }: { issueId: string }) {
  const { user } = useAuth();
  const [posts, setPosts] = useState<DiscussionPost[] | null>(null);
  const [loadError, setLoadError] = useState("");
  const [submitError, setSubmitError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [text, setText] = useState("");
  const [responses, setResponses] = useState<CouncilResponseRecord[] | null>(null);
  const [responseLoadError, setResponseLoadError] = useState("");
  const [responseError, setResponseError] = useState("");
  const [responseSaved, setResponseSaved] = useState(false);
  const [responseSubmitting, setResponseSubmitting] = useState(false);
  const url = apiUrl(`/api/issues/${issueId}/comments`);

  useEffect(() => {
    const controller = new AbortController();

    async function loadDiscussion() {
      try {
        const response = await fetch(url, { signal: controller.signal });
        if (response.status === 404) {
          setLoadError("Issue not found.");
          return;
        }
        if (!response.ok) throw new Error("Could not load discussion.");
        setPosts(await response.json());
      } catch {
        if (!controller.signal.aborted) {
          setLoadError("Could not load the discussion. Reload to try again.");
        }
      }
    }

    async function loadResponses() {
      try {
        setResponses(await getCouncilResponses(issueId, controller.signal));
      } catch (error) {
        if (!controller.signal.aborted) {
          setResponseLoadError(
            error instanceof Error
              ? error.message
              : "Could not load responses for this issue.",
          );
        }
      }
    }

    void loadDiscussion();
    void loadResponses();
    return () => controller.abort();
  }, [url, issueId]);

  async function addPost(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (posts === null || submitting || !text.trim()) return;

    const form = new FormData(event.currentTarget);
    setSubmitting(true);
    setSubmitError("");
    try {
      const response = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json", ...authHeaders() },
        body: JSON.stringify({ post_type: form.get("post_type"), text: text.trim() }),
      });
      if (!response.ok) throw new Error("Could not add post.");
      const post: DiscussionPost = await response.json();
      setPosts([...posts, post]);
      setText("");
    } catch {
      setSubmitError("Could not add the post. Please try again.");
    } finally {
      setSubmitting(false);
    }
  }

  async function saveCouncilResponse(values: CouncilResponseFormValues) {
    if (responseSubmitting) return;

    setResponseSubmitting(true);
    setResponseError("");
    setResponseSaved(false);
    try {
      await submitCouncilResponse(issueId, values);
      setResponses(await getCouncilResponses(issueId));
      setResponseSaved(true);
    } catch (error) {
      setResponseError(
        error instanceof Error
          ? error.message
          : "Could not save the response. Please try again.",
      );
    } finally {
      setResponseSubmitting(false);
    }
  }

  return (
    <section className="mx-auto max-w-2xl space-y-5 px-4 py-6">
      <Link to="/issues" className="underline">Back to issues</Link>
      <h1 className="text-2xl font-semibold">Discussion for issue #{issueId}</h1>
      {loadError && <p role="alert">{loadError}</p>}
      {posts === null && !loadError && <p role="status">Loading discussion…</p>}
      {posts?.length === 0 && <p>No posts yet.</p>}
      {posts && posts.length > 0 && (
        <ul aria-label="Discussion posts" className="space-y-3">
          {posts.map((post) => (
            <li key={post.post_id} className="rounded-md border p-3">
              <h2 className="font-semibold capitalize">{post.post_type}</h2>
              <p className="whitespace-pre-wrap wrap-break-word">{post.text}</p>
            </li>
          ))}
        </ul>
      )}
      <section aria-labelledby="council-responses-heading" className="space-y-3">
        <h2 id="council-responses-heading" className="text-xl font-semibold">
          Council responses
        </h2>
        {responseLoadError && <p role="alert">{responseLoadError}</p>}
        {responses === null && !responseLoadError && (
          <p role="status">Loading council responses…</p>
        )}
        {responses?.length === 0 && (
          <p>No council responses have been recorded for this issue yet.</p>
        )}
        {responses && responses.length > 0 && (
          <ul aria-label="Council responses" className="space-y-3">
            {responses.map((response) => (
              <li key={response.response_id} className="rounded-md border p-3">
                <p className="whitespace-pre-wrap wrap-break-word">
                  {response.response}
                </p>
                <p>
                  <span className="font-medium">Responsible organisation:</span>{" "}
                  {response.responsible_organisation}
                </p>
                <p>
                  <span className="font-medium">Next action:</span>{" "}
                  {response.next_action}
                </p>
                <time
                  dateTime={response.created_at.replace(" ", "T")}
                  className="text-sm text-muted-foreground"
                >
                  {response.created_at}
                </time>
              </li>
            ))}
          </ul>
        )}
      </section>
      {posts !== null && user?.role === "council_officer" && (
        <div className="border-t pt-5">
          <CouncilResponseForm
            onSubmit={saveCouncilResponse}
            disabled={responseSubmitting}
          />
          {responseError && <p role="alert" className="mt-3">{responseError}</p>}
          {responseSaved && <p role="status" className="mt-3">Response saved.</p>}
        </div>
      )}
      {posts !== null && user?.role === "resident" && (
        <form onSubmit={addPost} className="space-y-3">
          <div className="space-y-1">
            <label htmlFor="post-type" className="block">Post type</label>
            <select id="post-type" name="post_type" className="rounded-md border p-2" disabled={submitting}>
              {postTypes.map((type) => (
                <option key={type} value={type}>{type[0].toUpperCase() + type.slice(1)}</option>
              ))}
            </select>
          </div>
          <div className="space-y-1">
            <label htmlFor="post-text" className="block">Message</label>
            <textarea
              id="post-text"
              rows={4}
              required
              value={text}
              onChange={(event) => setText(event.target.value)}
              disabled={submitting}
              className="w-full rounded-md border p-2"
            />
          </div>
          {submitError && <p role="alert">{submitError}</p>}
          <button
            type="submit"
            disabled={submitting || !text.trim()}
            className="rounded-md bg-primary px-4 py-2 text-primary-foreground disabled:opacity-50"
          >
            {submitting ? "Posting…" : "Add post"}
          </button>
        </form>
      )}
    </section>
  );
}
