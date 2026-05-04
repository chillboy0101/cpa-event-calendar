import { describe, expect, it } from "vitest";
import { canDeleteEvent } from "@/lib/event-permissions";
import type { CalendarEventDetail, SessionUser } from "@/lib/types";

const admin: SessionUser = { id: "admin-1", role: "admin", name: "Admin" };
const owner: SessionUser = { id: "staff-1", role: "staff", name: "Owner" };
const otherStaff: SessionUser = { id: "staff-2", role: "staff", name: "Other Staff" };

function event(status: CalendarEventDetail["status"], ownerId = "staff-1"): CalendarEventDetail {
  return {
    id: `event-${status}`,
    title: "Planning Session",
    type: "Meeting",
    venue: "Conference Room A",
    status,
    startsAt: "2026-05-07T10:00:00.000Z",
    endsAt: "2026-05-07T11:00:00.000Z",
    ownerId,
    ownerName: "Owner",
    description: "Event description",
    createdAt: "2026-05-01T09:00:00.000Z",
    confirmedAt: null,
    confirmedByName: null,
    remarks: [],
    attachments: [],
  };
}

describe("event deletion permissions", () => {
  it("lets the event owner delete their own draft before approval", () => {
    expect(canDeleteEvent(owner, event("draft"))).toBe(true);
    expect(canDeleteEvent(otherStaff, event("draft"))).toBe(false);
  });

  it("limits approved, completed, and cancelled event deletion to admins", () => {
    for (const status of ["confirmed", "completed", "cancelled"] as const) {
      expect(canDeleteEvent(admin, event(status))).toBe(true);
      expect(canDeleteEvent(owner, event(status))).toBe(false);
    }
  });
});
