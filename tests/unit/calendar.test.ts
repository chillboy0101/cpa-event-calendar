import { describe, expect, it } from "vitest";
import {
  buildMonthGrid,
  filterAgendaItems,
  formatAccraDateTime,
} from "@/lib/calendar";

const events = [
  {
    id: "evt-1",
    title: "CPA Quarterly Meeting",
    type: "Meeting",
    venue: "Conference Room A",
    status: "confirmed" as const,
    startsAt: "2026-05-07T18:00:00.000Z",
    endsAt: "2026-05-07T19:30:00.000Z",
    ownerName: "Antinnicy",
  },
  {
    id: "evt-2",
    title: "Internal Audit",
    type: "Audit",
    venue: "Head Office",
    status: "draft" as const,
    startsAt: "2026-05-14T10:00:00.000Z",
    endsAt: "2026-05-14T12:00:00.000Z",
    ownerName: "CPA Staff",
  },
];

describe("calendar helpers", () => {
  it("builds a six-week month grid with outside-month days and assigned events", () => {
    const grid = buildMonthGrid(2026, 4, events);

    expect(grid).toHaveLength(42);
    expect(grid[0]).toMatchObject({ day: 26, isCurrentMonth: false });
    expect(grid[5]).toMatchObject({ day: 1, isCurrentMonth: true });
    expect(grid.find((cell) => cell.isoDate === "2026-05-07")?.events).toHaveLength(1);
  });

  it("assigns multi-day events to every covered day", () => {
    const multiDayEvent = {
      id: "evt-roadshow",
      title: "CPA Roadshow",
      type: "Outreach",
      venue: "Regional Offices",
      status: "confirmed" as const,
      startsAt: "2026-05-04T15:32:00.000Z",
      endsAt: "2026-05-08T12:00:00.000Z",
      ownerName: "CPA Administrator",
    };

    const grid = buildMonthGrid(2026, 4, [multiDayEvent]);
    const eventDates = grid
      .filter((cell) => cell.events.some((event) => event.id === multiDayEvent.id))
      .map((cell) => cell.isoDate);

    expect(eventDates).toEqual([
      "2026-05-04",
      "2026-05-05",
      "2026-05-06",
      "2026-05-07",
      "2026-05-08",
    ]);
    expect(grid.find((cell) => cell.isoDate === "2026-05-03")?.events).toHaveLength(0);
    expect(grid.find((cell) => cell.isoDate === "2026-05-09")?.events).toHaveLength(0);
  });

  it("filters agenda items by status and search text", () => {
    const result = filterAgendaItems(events, {
      query: "audit",
      statuses: ["draft"],
    });

    expect(result.map((event) => event.id)).toEqual(["evt-2"]);
  });

  it("formats event timestamps in Africa/Accra time", () => {
    expect(formatAccraDateTime("2026-05-07T18:00:00.000Z")).toContain("7 May 2026");
    expect(formatAccraDateTime("2026-05-07T18:00:00.000Z")).toContain("18:00");
  });
});
