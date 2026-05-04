import { describe, expect, it } from "vitest";
import {
  assertAllowedTransition,
  createEventInputSchema,
  eventStatusOptions,
  getEventApprovalState,
} from "@/lib/events";

describe("event workflow", () => {
  it("allows the official Draft -> Confirmed -> Completed path", () => {
    expect(assertAllowedTransition("draft", "confirmed")).toBe("confirmed");
    expect(assertAllowedTransition("confirmed", "completed")).toBe("completed");
  });

  it("rejects transitions that would make cancelled events active again", () => {
    expect(() => assertAllowedTransition("cancelled", "confirmed")).toThrow(
      "Cancelled events cannot be reactivated",
    );
  });

  it("validates operational event fields", () => {
    const parsed = createEventInputSchema.parse({
      title: "CPA Quarterly Meeting",
      type: "Meeting",
      venue: "Conference Room A",
      startsAt: "2026-05-07T18:00",
      endsAt: "2026-05-07T19:30",
      description: "Quarterly planning session",
      status: "draft",
    });

    expect(parsed.title).toBe("CPA Quarterly Meeting");
    expect(eventStatusOptions).toEqual(["draft", "confirmed", "completed", "cancelled"]);
  });

  it("summarizes the real system approval state for event detail pages", () => {
    expect(
      getEventApprovalState({
        status: "confirmed",
        confirmedAt: "2026-05-02T12:00:00.000Z",
        confirmedByName: "CPA Administrator",
      }),
    ).toMatchObject({
      label: "Approved",
      actorLabel: "CPA Administrator",
      timestamp: "2026-05-02T12:00:00.000Z",
      summary: "This event has been approved and can proceed.",
    });

    expect(getEventApprovalState({ status: "draft", confirmedAt: null, confirmedByName: null }).label).toBe(
      "Awaiting approval",
    );
  });
});
