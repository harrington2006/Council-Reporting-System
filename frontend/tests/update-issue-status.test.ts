import assert from "node:assert/strict";
import { afterEach, mock, test } from "node:test";
import { updateIssueStatus } from "../src/actions/issues.ts";

const saved = new Map<string, string>();
globalThis.localStorage = {
  getItem: (key: string) => saved.get(key) ?? null,
} as Storage;

afterEach(() => {
  mock.restoreAll();
  saved.clear();
});

test("update sends the new status for the selected issue", async () => {
  const updated = { issue_id: 8, status: "in_progress" };
  const request = mock.method(
    globalThis,
    "fetch",
    async () => new Response(JSON.stringify(updated), { status: 200 }),
  );

  assert.deepEqual(await updateIssueStatus("8", "in_progress"), updated);
  const [url, options] = request.mock.calls[0].arguments;
  assert.equal(url, "/api/issues/8");
  assert.equal(options.method, "PATCH");
  assert.equal(options.headers["Content-Type"], "application/json");
  assert.deepEqual(JSON.parse(options.body), { status: "in_progress" });
});

test("update sends the signed-in council officer token", async () => {
  saved.set("civiclens-token", "officer-token");
  const request = mock.method(
    globalThis,
    "fetch",
    async () => new Response(JSON.stringify({}), { status: 200 }),
  );

  await updateIssueStatus("8", "closed");

  const [, options] = request.mock.calls[0].arguments;
  assert.equal(options.headers.Authorization, "Bearer officer-token");
});

test("update reports when the server refuses the change", async () => {
  mock.method(
    globalThis,
    "fetch",
    async () => new Response("", { status: 403 }),
  );

  await assert.rejects(
    updateIssueStatus("8", "closed"),
    /Could not update the status/,
  );
});
