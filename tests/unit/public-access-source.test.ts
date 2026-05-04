import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const appLayoutSource = readFileSync("src/app/(app)/layout.tsx", "utf8");
const calendarPageSource = readFileSync("src/app/(app)/calendar/page.tsx", "utf8");
const eventPageSource = readFileSync("src/app/(app)/events/[id]/page.tsx", "utf8");
const calendarClientSource = readFileSync("src/components/calendar/calendar-client.tsx", "utf8");
const sectionRecordsSource = readFileSync("src/components/events/section-records-client.tsx", "utf8");

describe("public calendar access source", () => {
  it("does not require a login for the shared calendar or event detail pages", () => {
    expect(appLayoutSource).toContain("getCurrentUser");
    expect(appLayoutSource).not.toContain("requireCurrentUser");
    expect(calendarPageSource).toContain("getCurrentUser");
    expect(calendarPageSource).not.toContain("requireCurrentUser");
    expect(eventPageSource).toContain("getCurrentUser");
    expect(eventPageSource).not.toContain("requireCurrentUser");
  });

  it("keeps public visitors read-only while signed-in admins can manage records", () => {
    expect(calendarClientSource).toContain('canPerform(user, "create:event")');
    expect(calendarClientSource).toContain("{canCreateEvent ? (");
    expect(eventPageSource).toContain('canPerform(user, "add:remark")');
    expect(eventPageSource).toContain("user ? canDeleteEvent(user, event) : false");
    expect(sectionRecordsSource).toContain("SessionUser | null");
    expect(sectionRecordsSource).toContain("currentUser?.role === \"admin\"");
  });

  it("removes the visible event type field from the event workflow", () => {
    expect(calendarClientSource).not.toContain("Event Type");
    expect(calendarClientSource).not.toContain('name="type"');
    expect(eventPageSource).not.toContain("Event Type");
  });
});
