import assert from "node:assert/strict";
import { afterEach, mock, test } from "node:test";
import { submitProposal } from "../src/actions/proposals.ts";

afterEach(() => mock.restoreAll());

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
