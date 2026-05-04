/** @vitest-environment jsdom */

import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { CalendarClient } from "@/components/calendar/calendar-client";
import type { CalendarEventDetail, SessionUser } from "@/lib/types";

vi.mock("@/app/actions/events", () => ({
  addRemarkAction: vi.fn(),
  createEventAction: vi.fn(),
  updateEventStatusAction: vi.fn(),
  uploadAttachmentAction: vi.fn(),
}));

const events: CalendarEventDetail[] = [
  {
    id: "evt-quarterly",
    title: "CPA Quarterly Meeting",
    type: "Meeting",
    venue: "Conference Room A",
    status: "confirmed",
    startsAt: "2026-05-07T18:00:00.000Z",
    endsAt: "2026-05-07T19:30:00.000Z",
    ownerId: "user-admin",
    ownerName: "CPA Administrator",
    description: "Quarterly CPA planning meeting for public education and stakeholder events.",
    createdAt: "2026-05-01T09:00:00.000Z",
    confirmedAt: "2026-05-02T09:00:00.000Z",
    confirmedByName: "CPA Administrator",
    remarks: [
      {
        id: "remark-finance",
        eventId: "evt-quarterly",
        sectionId: "section-finance",
        sectionName: "Finance Section",
        sectionColor: "#0b5cab",
        body: "Budget approved for refreshments.",
        authorName: "Finance Officer",
        createdAt: "2026-05-02T10:00:00.000Z",
      },
    ],
    attachments: [],
  },
  {
    id: "evt-stakeholder",
    title: "Stakeholder Briefing",
    type: "Briefing",
    venue: "Boardroom",
    status: "confirmed",
    startsAt: "2026-05-07T20:00:00.000Z",
    endsAt: "2026-05-07T21:00:00.000Z",
    ownerId: "user-admin",
    ownerName: "CPA Administrator",
    description: "Briefing with stakeholder engagement leads.",
    createdAt: "2026-05-01T09:00:00.000Z",
    confirmedAt: "2026-05-02T09:00:00.000Z",
    confirmedByName: "CPA Administrator",
    remarks: [],
    attachments: [],
  },
  {
    id: "evt-media-prep",
    title: "Media Prep",
    type: "Media",
    venue: "Media Room",
    status: "draft",
    startsAt: "2026-05-07T16:00:00.000Z",
    endsAt: "2026-05-07T17:00:00.000Z",
    ownerId: "user-admin",
    ownerName: "CPA Administrator",
    description: "Prepare media notes for the quarterly meeting.",
    createdAt: "2026-05-01T09:00:00.000Z",
    confirmedAt: null,
    confirmedByName: null,
    remarks: [],
    attachments: [],
  },
  {
    id: "evt-audit",
    title: "Internal Audit",
    type: "Audit",
    venue: "Head Office",
    status: "draft",
    startsAt: "2026-05-14T10:00:00.000Z",
    endsAt: "2026-05-14T12:00:00.000Z",
    ownerId: "user-admin",
    ownerName: "CPA Administrator",
    description: "Internal preparation audit.",
    createdAt: "2026-05-01T09:00:00.000Z",
    confirmedAt: null,
    confirmedByName: null,
    remarks: [],
    attachments: [],
  },
  {
    id: "evt-cancelled",
    title: "Cancelled Press Briefing",
    type: "Briefing",
    venue: "Press Room",
    status: "cancelled",
    startsAt: "2026-05-28T14:00:00.000Z",
    endsAt: "2026-05-28T15:00:00.000Z",
    ownerId: "user-admin",
    ownerName: "CPA Administrator",
    description: "Cancelled media briefing.",
    createdAt: "2026-05-01T09:00:00.000Z",
    confirmedAt: "2026-05-02T09:00:00.000Z",
    confirmedByName: "CPA Administrator",
    remarks: [],
    attachments: [],
  },
];

const user: SessionUser = {
  id: "user-admin",
  name: "CPA Administrator",
  email: "admin@gra.gov.gh",
  role: "admin",
};

describe("CalendarClient layout", () => {
  it("uses the full page for the month calendar and opens event links from the day picker", async () => {
    render(<CalendarClient events={events} user={user} />);

    expect(screen.getByTestId("calendar-shell").className).not.toContain("xl:grid-cols");
    expect(screen.getByTestId("calendar-shell").className).toContain("100dvh");
    expect(screen.getByTestId("month-calendar")).toBeTruthy();
    expect(screen.getByTestId("month-calendar").className).toContain("flex");
    expect(screen.getByTestId("calendar-grid").className).toContain("auto-rows-fr");
    expect(screen.queryByTestId("side-panel")).toBeNull();
    expect(screen.queryByTestId("event-panel")).toBeNull();
    expect(screen.queryByTestId("open-agenda")).toBeNull();
    expect(screen.getByPlaceholderText("Search events")).toBeTruthy();
    expect(screen.queryByPlaceholderText("Remark")).toBeNull();
    expect(screen.queryByText("Upload Private File")).toBeNull();

    expect(screen.queryByRole("link", { name: "CPA Quarterly Meeting, Conference Room A" })).toBeNull();
    expect(screen.getByText("CPA Quarterly Meeting")).toBeTruthy();
    expect(screen.getByText("18:00")).toBeTruthy();
    expect(screen.getByText("Conference Room A")).toBeTruthy();

    await userEvent.type(screen.getByPlaceholderText("Search events"), "audit");

    expect(screen.queryByText("CPA Quarterly Meeting")).toBeNull();
    expect(screen.getByText("Internal Audit")).toBeTruthy();
    expect(screen.queryByRole("link", { name: "Internal Audit, Head Office" })).toBeNull();

    await userEvent.click(screen.getByTestId("calendar-day-2026-05-14"));

    const dayDialog = screen.getByRole("dialog", { name: "Events on 14 May 2026" });
    const audit = within(dayDialog).getByRole("link", { name: "Internal Audit, Head Office" });
    expect(audit.getAttribute("href")).toBe("/events/evt-audit");
  });

  it("opens add event in a modal and shows overflow day events in a day modal", async () => {
    render(<CalendarClient events={events} user={user} />);

    expect(screen.queryByRole("dialog", { name: "Add Event" })).toBeNull();
    expect(screen.queryByTestId("event-create-form")).toBeNull();

    await userEvent.click(screen.getByRole("button", { name: "Add Event" }));

    const addEventDialog = screen.getByRole("dialog", { name: "Add Event" });
    const createForm = screen.getByTestId("event-create-form");

    expect(addEventDialog).toBeTruthy();
    expect(screen.getByPlaceholderText("Event title")).toBeTruthy();
    expect(within(addEventDialog).queryByText("Status")).toBeNull();
    expect(createForm.querySelector('select[name="status"]')).toBeNull();
    expect(createForm.querySelector('input[name="status"][value="draft"]')).toBeTruthy();
    expect(screen.getByRole("option", { name: "Approved" })).toBeTruthy();
    expect(screen.queryByRole("option", { name: "Confirmed" })).toBeNull();

    await userEvent.click(screen.getByRole("button", { name: "Close event form" }));

    await userEvent.click(screen.getByTestId("calendar-day-2026-05-07"));

    const dayDialog = screen.getByRole("dialog", { name: "Events on 7 May 2026" });
    expect(dayDialog).toBeTruthy();
    expect(within(dayDialog).getByRole("link", { name: "Media Prep, Media Room" })).toBeTruthy();
    expect(within(dayDialog).getByRole("link", { name: "CPA Quarterly Meeting, Conference Room A" })).toBeTruthy();
    expect(within(dayDialog).getByRole("link", { name: "Stakeholder Briefing, Boardroom" })).toBeTruthy();
  });

  it("opens the day schedule when the calendar day cell is clicked", async () => {
    render(<CalendarClient events={events} user={user} />);

    const dayCell = screen.getByTestId("calendar-day-2026-05-07");

    await userEvent.click(dayCell);

    const dayDialog = screen.getByRole("dialog", { name: "Events on 7 May 2026" });
    expect(within(dayDialog).getByRole("link", { name: "Media Prep, Media Room" })).toBeTruthy();
    expect(within(dayDialog).getByRole("link", { name: "Stakeholder Briefing, Boardroom" })).toBeTruthy();
  });

  it("opens the day picker when an event preview is clicked instead of navigating directly", async () => {
    render(<CalendarClient events={events} user={user} />);

    expect(screen.queryByRole("link", { name: "CPA Quarterly Meeting, Conference Room A" })).toBeNull();

    await userEvent.click(screen.getByTestId("calendar-event-stack-card-evt-quarterly"));

    const dayDialog = screen.getByRole("dialog", { name: "Events on 7 May 2026" });
    const quarterly = within(dayDialog).getByRole("link", { name: "CPA Quarterly Meeting, Conference Room A" });
    expect(quarterly.getAttribute("href")).toBe("/events/evt-quarterly");
  });

  it("keeps day cells clean and shows the event count inside the day picker", async () => {
    render(<CalendarClient events={events} user={user} />);

    expect(screen.queryByTestId("calendar-day-count-2026-05-07")).toBeNull();

    const stack = screen.getByTestId("calendar-event-stack-2026-05-07");
    expect(stack.className).toContain("relative");
    expect(stack.className).toContain("h-[4.25rem]");

    expect(screen.getByTestId("calendar-event-stack-card-evt-media-prep").getAttribute("style")).toContain(
      "left: 0px",
    );
    expect(screen.getByTestId("calendar-event-stack-card-evt-quarterly").getAttribute("style")).toContain(
      "left: 7px",
    );
    expect(screen.getByTestId("calendar-event-stack-card-evt-stakeholder").getAttribute("style")).toContain(
      "z-index: 3",
    );

    await userEvent.click(screen.getByTestId("calendar-day-2026-05-07"));
    expect(screen.getByTestId("day-schedule-count").textContent).toBe("3");
  });

  it("shows multi-day events as continuation segments across covered dates", async () => {
    const multiDayEvents: CalendarEventDetail[] = [
      {
        id: "evt-roadshow",
        title: "CPA Roadshow",
        type: "Outreach",
        venue: "Regional Offices",
        status: "confirmed",
        startsAt: "2026-05-04T15:32:00.000Z",
        endsAt: "2026-05-08T12:00:00.000Z",
        ownerId: "user-admin",
        ownerName: "CPA Administrator",
        description: "Regional public education roadshow.",
        createdAt: "2026-05-01T09:00:00.000Z",
        confirmedAt: "2026-05-02T09:00:00.000Z",
        confirmedByName: "CPA Administrator",
        remarks: [],
        attachments: [],
      },
    ];

    render(<CalendarClient events={multiDayEvents} user={user} />);

    expect(screen.getByTestId("calendar-event-span-evt-roadshow-2026-05-04").className).toContain("rounded-r-none");
    expect(screen.getByTestId("calendar-event-span-evt-roadshow-2026-05-05").className).toContain("rounded-none");
    expect(screen.getByTestId("calendar-event-span-evt-roadshow-2026-05-08").className).toContain("rounded-l-none");

    await userEvent.click(screen.getByTestId("calendar-day-2026-05-06"));

    const dayDialog = screen.getByRole("dialog", { name: "Events on 6 May 2026" });
    expect(within(dayDialog).getByRole("link", { name: "CPA Roadshow, Regional Offices" })).toBeTruthy();
  });

  it("keeps the add event action on the calendar title row for mobile", () => {
    render(<CalendarClient events={events} user={user} />);

    const titleRow = screen.getByTestId("calendar-title-row");
    const addEventButton = within(titleRow).getByRole("button", { name: "Add Event" });
    expect(addEventButton).toBeTruthy();
    expect(titleRow.className).toContain("grid-cols-[minmax(0,1fr)_8.75rem]");
    expect(within(titleRow).getByTestId("calendar-date-controls").className).toContain("w-full");
    expect(screen.getByLabelText("Month").className).toBe(screen.getByLabelText("Year").className);
    expect(screen.getByLabelText("Year").className).toContain("pr-7");
    expect(addEventButton.className).toContain("w-full");
    expect(screen.getByLabelText("Status filter").className).toContain("w-full");
    expect(screen.getByRole("option", { name: "Approved" })).toBeTruthy();
  });

  it("lets users choose month and year from the top selector", async () => {
    render(<CalendarClient events={events} user={user} />);

    await userEvent.selectOptions(screen.getByLabelText("Month"), "5");
    await userEvent.selectOptions(screen.getByLabelText("Year"), "2027");

    expect(screen.getByRole("heading", { name: "June 2027" })).toBeTruthy();
  });

  it("uses compact month labels and current-date defaults for the add event form", async () => {
    render(<CalendarClient events={events} user={user} />);

    expect(screen.getByRole("option", { name: "Dec" })).toBeTruthy();
    expect(screen.queryByRole("option", { name: "December" })).toBeNull();

    await userEvent.click(screen.getByRole("button", { name: "Add Event" }));

    const startInput = screen.getByLabelText("Start") as HTMLInputElement;
    expect(startInput.value).not.toBe("2026-05-07T09:00");
    expect(startInput.value).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/);
  });

  it("keeps the day schedule scrollable when many events are listed", async () => {
    render(<CalendarClient events={events} user={user} />);

    await userEvent.click(screen.getByTestId("calendar-day-2026-05-07"));

    expect(screen.getByTestId("day-schedule-list").className).toContain("overflow-y-auto");
    expect(screen.getByTestId("day-schedule-list").className).toContain("max-h");
  });

  it("filters cancelled events and renders them with their own colour", async () => {
    render(<CalendarClient events={events} user={user} />);

    await userEvent.selectOptions(screen.getByLabelText("Status filter"), "cancelled");

    expect(screen.getByText("Cancelled Press Briefing")).toBeTruthy();
    expect(screen.queryByText("CPA Quarterly Meeting")).toBeNull();
    expect(screen.getByTestId("calendar-event-evt-cancelled").className).toContain("border-red");
  });
});
