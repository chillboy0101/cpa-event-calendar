import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const eventPageSource = readFileSync("src/app/(app)/events/[id]/page.tsx", "utf8");

describe("event detail page source", () => {
  it("does not render extra status badges when approval state is already shown", () => {
    const statusBadgeUsages = eventPageSource.match(/<StatusBadge/g) ?? [];

    expect(statusBadgeUsages).toHaveLength(0);
    expect(eventPageSource).not.toContain("approvalToneClass");
    expect(eventPageSource).toContain("Event Title");
  });

  it("shows the event title and venue in the header without an event type badge", () => {
    expect(eventPageSource).toContain('<p className="text-xs font-semibold uppercase tracking-[0.12em] text-slate-500">Event Title</p>');
    expect(eventPageSource).toContain('<p className="mt-2 text-sm text-slate-500">{event.venue}</p>');
    expect(eventPageSource).not.toContain("rounded-md bg-surface-muted px-2 py-1 font-semibold text-slate-700");
  });

  it("does not show event type in the event record details", () => {
    expect(eventPageSource).not.toContain("<dt className=\"text-slate-500\">Event Type</dt>");
    expect(eventPageSource).not.toContain("<dd className=\"mt-1 font-semibold text-slate-900\">{event.type}</dd>");
  });

  it("uses a dedicated evidence upload form instead of unclear native upload wording", () => {
    expect(eventPageSource).toContain("EvidenceUploadForm");
    expect(eventPageSource).not.toContain("Upload Private File");
    expect(eventPageSource).not.toContain('type="file" className="block w-full');
  });

  it("shows same-day event switching beside the calendar back link", () => {
    expect(eventPageSource).toContain("listEventDetails");
    expect(eventPageSource).toContain("sameDayEvents");
    expect(eventPageSource).toContain("Other events this day");
    expect(eventPageSource).toContain("md:items-center md:justify-between");
    expect(eventPageSource).toContain("overflow-x-auto");
    expect(eventPageSource).toContain("shrink-0");
  });

  it("uses approved wording and exposes deletion through event-specific permissions", () => {
    expect(eventPageSource).toContain("deleteEventAction");
    expect(eventPageSource).toContain("DeleteEventForm");
    expect(eventPageSource).toContain("canDeleteEvent");
    expect(eventPageSource).toContain('label="Approve"');
    expect(eventPageSource).not.toContain('label="Confirm"');
  });

  it("renders section records through the editable records client", () => {
    expect(eventPageSource).toContain("SectionRecordsClient");
  });
});
