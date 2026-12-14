import assert from "node:assert/strict";
import { afterEach, mock, test } from "node:test";
import { reportIssue, uploadIssuePhoto } from "../src/actions/issues.ts";

// Node has no localStorage, so give the tests a small in-memory one.
const saved = new Map<string, string>();
globalThis.localStorage = {
  getItem: (key: string) => saved.get(key) ?? null,
} as Storage;

afterEach(() => {
  mock.restoreAll();
  saved.clear();
});

const report = {
  category: "pothole" as const,
  street_name: "Wivenhoe Road",
  postcode: "CO4 3SQ",
  description: "A deep pothole near the bus stop.",
  desired_outcome: "Please repair the road surface.",
};

test("report posts the issue as JSON and returns the saved issue", async () => {
  const created = { ...report, issue_id: 12, status: "reported" };
  const request = mock.method(
    globalThis,
    "fetch",
    async () => new Response(JSON.stringify(created), { status: 201 }),
  );

  assert.deepEqual(await reportIssue(report), created);
  const [url, options] = request.mock.calls[0].arguments;
  assert.equal(url, "/api/issues/");
  assert.equal(options.method, "POST");
  assert.equal(options.headers["Content-Type"], "application/json");
  assert.deepEqual(JSON.parse(options.body), report);
});

test("report sends the signed-in resident token", async () => {
  saved.set("civiclens-token", "resident-token");
  const request = mock.method(
    globalThis,
    "fetch",
    async () => new Response(JSON.stringify({}), { status: 201 }),
  );

  await reportIssue(report);

  const [, options] = request.mock.calls[0].arguments;
  assert.equal(options.headers.Authorization, "Bearer resident-token");
});

test("report shows the server's reason when it is rejected", async () => {
  mock.method(
    globalThis,
    "fetch",
    async () =>
      new Response(JSON.stringify({ detail: "Choose a valid issue category." }), {
        status: 422,
      }),
  );

  await assert.rejects(reportIssue(report), /Choose a valid issue category/);
});

test("report falls back to a general message when the server gives no reason", async () => {
  mock.method(globalThis, "fetch", async () => new Response("", { status: 500 }));

  await assert.rejects(reportIssue(report), /could not submit your report/);
});

test("photo is uploaded as form data for the reported issue", async () => {
  saved.set("civiclens-token", "resident-token");
  const request = mock.method(
    globalThis,
    "fetch",
    async () => new Response(JSON.stringify({ issue_id: 12 }), { status: 200 }),
  );
  const photo = new File(["image bytes"], "road.png", { type: "image/png" });

  await uploadIssuePhoto(12, photo);

  const [url, options] = request.mock.calls[0].arguments;
  assert.equal(url, "/api/issues/12/photo");
  assert.equal(options.method, "POST");
  assert.ok(options.body instanceof FormData);
  assert.equal((options.body.get("photo") as File).name, "road.png");
  // The browser sets the multipart Content-Type itself, so it must not be set here.
  assert.equal(options.headers["Content-Type"], undefined);
  assert.equal(options.headers.Authorization, "Bearer resident-token");
});

test("photo upload shows the server's reason when it is rejected", async () => {
  mock.method(
    globalThis,
    "fetch",
    async () =>
      new Response(JSON.stringify({ detail: "Photo must be 5 MB or smaller." }), {
        status: 413,
      }),
  );
  const photo = new File(["image bytes"], "road.png", { type: "image/png" });

  await assert.rejects(uploadIssuePhoto(12, photo), /Photo must be 5 MB or smaller/);
});

test("report sends the pinned map location with the issue", async () => {
  const request = mock.method(
    globalThis,
    "fetch",
    async () => new Response(JSON.stringify({}), { status: 201 }),
  );
  const pinned = { ...report, latitude: 51.88912, longitude: 0.94321 };

  await reportIssue(pinned);

  const [, options] = request.mock.calls[0].arguments;
  assert.deepEqual(JSON.parse(options.body), pinned);
});
