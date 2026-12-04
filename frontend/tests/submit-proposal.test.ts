import assert from "node:assert/strict";
import { afterEach, mock, test } from "node:test";
import { submitProposal } from "../src/actions/proposals.ts";

// Node has no localStorage, so give the tests a small in-memory one.
const saved = new Map<string, string>();
globalThis.localStorage = {
  getItem: (key: string) => saved.get(key) ?? null,
} as Storage;

afterEach(() => {
  mock.restoreAll();
  saved.clear();
});

const proposal = {
  title: "Zebra crossing",
  category: "transport-roads",
  location: "Wivenhoe Road",
  summary: "Add a crossing near the bus stop",
  description: "A crossing would let children cross safely.",
  affected_who: "Residents, school children, bus users",
};

test("submit posts the proposal as JSON and returns the saved proposal", async () => {
  const saved = { proposal_id: 1, user_id: 1, ...proposal };
  const request = mock.method(
    globalThis,
    "fetch",
    async () => new Response(JSON.stringify(saved), { status: 201 }),
  );

  assert.deepEqual(await submitProposal(proposal), saved);
  const [url, options] = request.mock.calls[0].arguments;
  assert.equal(url, "/api/proposals/");
  assert.equal(options.method, "POST");
  assert.equal(options.headers["Content-Type"], "application/json");
  assert.deepEqual(JSON.parse(options.body), proposal);
});

test("submit reports a rejected proposal as an error", async () => {
  mock.method(
    globalThis,
    "fetch",
    async () => new Response("", { status: 422 }),
  );

  await assert.rejects(
    submitProposal(proposal),
    /Could not submit your proposal/,
  );
});

test("submit sends the saved login token", async () => {
  saved.set("civiclens-token", "abc");
  const request = mock.method(
    globalThis,
    "fetch",
    async () => new Response(JSON.stringify({}), { status: 201 }),
  );

  await submitProposal(proposal);

  const [, options] = request.mock.calls[0].arguments;
  assert.equal(options.headers.Authorization, "Bearer abc");
});
