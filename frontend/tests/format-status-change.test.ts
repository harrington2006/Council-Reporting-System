import { describe, expect, it } from "vitest";
import { formatStatusChange } from "@/pages/issues-detail/format";

describe("formatStatusChange", () => {
  it("shows a status change with readable labels", () => {
    expect(formatStatusChange("reported -> in_progress")).toBe(
      "Reported → In progress",
    );
  });

  it("shows a single status as its label", () => {
    expect(formatStatusChange("closed")).toBe("Closed");
  });

  it("keeps an unknown status as it is", () => {
    expect(formatStatusChange("resolved -> archived")).toBe("Resolved → archived");
  });
});
