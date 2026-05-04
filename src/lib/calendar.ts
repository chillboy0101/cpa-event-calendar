import type { CalendarEventSummary, EventStatus } from "@/lib/types";

export type MonthCell = {
  date: Date;
  isoDate: string;
  day: number;
  isCurrentMonth: boolean;
  events: CalendarEventSummary[];
};

export type AgendaFilter = {
  query?: string;
  statuses?: EventStatus[];
};

const dayInMs = 24 * 60 * 60 * 1000;

export function toIsoDate(date: Date): string {
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, "0");
  const day = String(date.getUTCDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function buildMonthGrid(
  year: number,
  monthIndex: number,
  events: CalendarEventSummary[],
): MonthCell[] {
  const firstOfMonth = new Date(Date.UTC(year, monthIndex, 1));
  const startOffset = firstOfMonth.getUTCDay();
  const gridStart = new Date(firstOfMonth.getTime() - startOffset * dayInMs);
  const eventsByDate = new Map<string, CalendarEventSummary[]>();

  for (const event of events) {
    const start = new Date(`${event.startsAt.slice(0, 10)}T00:00:00.000Z`);
    const end = new Date(`${event.endsAt.slice(0, 10)}T00:00:00.000Z`);

    for (let time = start.getTime(); time <= end.getTime(); time += dayInMs) {
      const key = toIsoDate(new Date(time));
      const bucket = eventsByDate.get(key) ?? [];
      bucket.push(event);
      eventsByDate.set(key, bucket);
    }
  }

  return Array.from({ length: 42 }, (_, index) => {
    const date = new Date(gridStart.getTime() + index * dayInMs);
    const isoDate = toIsoDate(date);

    return {
      date,
      isoDate,
      day: date.getUTCDate(),
      isCurrentMonth: date.getUTCMonth() === monthIndex,
      events: eventsByDate.get(isoDate) ?? [],
    };
  });
}

export function filterAgendaItems(
  events: CalendarEventSummary[],
  filter: AgendaFilter,
): CalendarEventSummary[] {
  const query = filter.query?.trim().toLowerCase();
  const statuses = new Set(filter.statuses ?? []);

  return events
    .filter((event) => statuses.size === 0 || statuses.has(event.status))
    .filter((event) => {
      if (!query) return true;

      const searchable = [event.title, event.type, event.venue, event.ownerName, event.status]
        .join(" ")
        .toLowerCase();
      return searchable.includes(query);
    })
    .sort((a, b) => a.startsAt.localeCompare(b.startsAt));
}

export function formatAccraDateTime(value: string | Date): string {
  const date = typeof value === "string" ? new Date(value) : value;

  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "Africa/Accra",
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(date);
}

export function getMonthTitle(year: number, monthIndex: number): string {
  return new Intl.DateTimeFormat("en-GB", {
    month: "long",
    year: "numeric",
    timeZone: "Africa/Accra",
  }).format(new Date(Date.UTC(year, monthIndex, 1)));
}
