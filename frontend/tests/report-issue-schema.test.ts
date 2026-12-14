import assert from "node:assert/strict";
import { test } from "node:test";
import { reportIssueSchema } from "../src/lib/validations/report-issue.ts";

const report = {
  category: "pothole",
  street_name: "Wivenhoe Road",
  postcode: "CO4 3SQ",
  description: "A deep pothole near the bus stop.",
  desired_outcome: "Please repair the road surface.",
};

test("a report without a map pin is valid", () => {
  assert.equal(reportIssueSchema.safeParse(report).success, true);
});

test("a report with both coordinates is valid", () => {
  const result = reportIssueSchema.safeParse({
    ...report,
    latitude: 51.88912,
    longitude: 0.94321,
  });
  assert.equal(result.success, true);
});

test("a report with only one coordinate is rejected", () => {
  assert.equal(
    reportIssueSchema.safeParse({ ...report, latitude: 51.88912 }).success,
    false,
  );
  assert.equal(
    reportIssueSchema.safeParse({ ...report, longitude: 0.94321 }).success,
    false,
  );
});

test("out-of-range coordinates are rejected", () => {
  assert.equal(
    reportIssueSchema.safeParse({ ...report, latitude: 91, longitude: 0 }).success,
    false,
  );
});
