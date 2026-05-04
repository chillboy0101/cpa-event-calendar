"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  CalendarPlus,
  ChevronLeft,
  ChevronRight,
  ListFilter,
  Search,
  X,
} from "lucide-react";
import { createEventAction } from "@/app/actions/events";
import { buildMonthGrid, filterAgendaItems, getMonthTitle } from "@/lib/calendar";
import { canPerform } from "@/lib/rbac";
import type { CalendarEventDetail, CalendarEventSummary, EventStatus, SessionUser } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";

const weekdays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const monthOptions = [
  { label: "Jan", name: "January" },
  { label: "Feb", name: "February" },
  { label: "Mar", name: "March" },
  { label: "Apr", name: "April" },
  { label: "May", name: "May" },
  { label: "Jun", name: "June" },
  { label: "Jul", name: "July" },
  { label: "Aug", name: "August" },
  { label: "Sep", name: "September" },
  { label: "Oct", name: "October" },
  { label: "Nov", name: "November" },
  { label: "Dec", name: "December" },
];

const statusAccent: Record<EventStatus, string> = {
  draft: "border-slate-400 bg-slate-50",
  confirmed: "border-green-500 bg-green-50",
  completed: "border-blue-500 bg-blue-50",
  cancelled: "border-red-500 bg-red-50",
};
const dateSelectClass =
  "h-9 min-w-0 flex-1 rounded-md border border-border bg-white pl-2 pr-7 text-xs font-semibold text-slate-950 outline-none focus:border-gra-blue focus:ring-2 focus:ring-blue-100 sm:text-sm lg:w-24 lg:flex-none";

function toDateTimeLocal(date: Date) {
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(
    date.getMinutes(),
  )}`;
}

function formatAccraTime(value: string) {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "Africa/Accra",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(new Date(value));
}

function formatAccraDateLabel(isoDate: string) {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "Africa/Accra",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date(`${isoDate}T00:00:00.000Z`));
}

type EventSpanPosition = "single" | "start" | "middle" | "end";

function getEventSpanPosition(event: CalendarEventSummary, isoDate: string): EventSpanPosition {
  const startDate = event.startsAt.slice(0, 10);
  const endDate = event.endsAt.slice(0, 10);

  if (startDate === endDate) return "single";
  if (isoDate === startDate) return "start";
  if (isoDate === endDate) return "end";
  return "middle";
}

function getEventSpanClass(position: EventSpanPosition): string {
  if (position === "start") return "mr-[-0.5rem] rounded-l-md rounded-r-none";
  if (position === "middle") return "mx-[-0.5rem] rounded-none border-l-0 pl-3";
  if (position === "end") return "ml-[-0.5rem] rounded-l-none rounded-r-md pl-3";
  return "rounded-md";
}

type DayDialogState = {
  dateLabel: string;
  events: CalendarEventSummary[];
};

export function CalendarClient({
  events,
  user,
}: {
  events: CalendarEventDetail[];
  user: SessionUser | null;
}) {
  const initial = events[0] ? new Date(events[0].startsAt) : new Date();
  const [year, setYear] = useState(initial.getUTCFullYear());
  const [monthIndex, setMonthIndex] = useState(initial.getUTCMonth());
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<EventStatus | "all">("all");
  const [showEventForm, setShowEventForm] = useState(false);
  const [selectedDay, setSelectedDay] = useState<DayDialogState | null>(null);
  const [defaultEventStart] = useState(() => {
    const now = new Date();
    now.setSeconds(0, 0);
    return now;
  });
  const canCreateEvent = canPerform(user, "create:event");

  const yearOptions = useMemo(() => {
    const eventYears = events.map((event) => new Date(event.startsAt).getUTCFullYear());
    const currentYear = new Date().getUTCFullYear();
    const minYear = Math.min(year, currentYear - 2, ...eventYears);
    const maxYear = Math.max(year, currentYear + 5, ...eventYears);

    return Array.from({ length: maxYear - minYear + 1 }, (_, index) => minYear + index);
  }, [events, year]);

  const summaries = useMemo(
    () =>
      events.map((event) => ({
        id: event.id,
        title: event.title,
        type: event.type,
        venue: event.venue,
        status: event.status,
        startsAt: event.startsAt,
        endsAt: event.endsAt,
        ownerName: event.ownerName,
      })),
    [events],
  );

  const filteredEvents = useMemo(
    () =>
      filterAgendaItems(summaries, {
        query,
        statuses: statusFilter === "all" ? [] : [statusFilter],
      }),
    [query, statusFilter, summaries],
  );
  const grid = useMemo(() => buildMonthGrid(year, monthIndex, filteredEvents), [year, monthIndex, filteredEvents]);

  const moveMonth = (delta: number) => {
    const next = new Date(Date.UTC(year, monthIndex + delta, 1));
    setYear(next.getUTCFullYear());
    setMonthIndex(next.getUTCMonth());
  };

  const defaultEventEnd = useMemo(() => new Date(defaultEventStart.getTime() + 60 * 60 * 1000), [defaultEventStart]);
  const startDefault = toDateTimeLocal(defaultEventStart);
  const endDefault = toDateTimeLocal(defaultEventEnd);

  return (
    <div data-testid="calendar-shell" className="h-[calc(100dvh-6rem)] md:h-[calc(100dvh-7rem)]">
      <section data-testid="month-calendar" className="flex h-full min-w-0 flex-col overflow-hidden rounded-lg border border-border bg-white shadow-sm">
        <div className="shrink-0 border-b border-border p-3">
          <div
            data-testid="calendar-title-row"
            className={cn(
              "grid items-center gap-2 lg:flex lg:flex-nowrap",
              canCreateEvent ? "grid-cols-[minmax(0,1fr)_8.75rem]" : "grid-cols-1",
            )}
          >
            <div data-testid="calendar-date-controls" className="flex w-full min-w-0 items-center gap-1">
              <Button variant="secondary" className="h-9 w-7 shrink-0 px-0 sm:w-9" onClick={() => moveMonth(-1)} title="Previous month">
                <ChevronLeft size={16} aria-hidden="true" />
                <span className="sr-only">Previous month</span>
              </Button>
              <Button variant="secondary" className="h-9 w-7 shrink-0 px-0 sm:w-9" onClick={() => moveMonth(1)} title="Next month">
                <ChevronRight size={16} aria-hidden="true" />
                <span className="sr-only">Next month</span>
              </Button>
              <h1 className="sr-only">{getMonthTitle(year, monthIndex)}</h1>
              <select
                aria-label="Month"
                title={monthOptions[monthIndex]?.name}
                value={monthIndex}
                onChange={(event) => setMonthIndex(Number(event.target.value))}
                className={dateSelectClass}
              >
                {monthOptions.map((month, index) => (
                  <option key={month.name} value={index} title={month.name}>
                    {month.label}
                  </option>
                ))}
              </select>
              <select
                aria-label="Year"
                value={year}
                onChange={(event) => setYear(Number(event.target.value))}
                className={dateSelectClass}
              >
                {yearOptions.map((optionYear) => (
                  <option key={optionYear} value={optionYear}>
                    {optionYear}
                  </option>
                ))}
              </select>
            </div>

            {canCreateEvent ? (
              <Button className="h-10 w-full shrink-0 px-2 lg:order-4 lg:w-40" onClick={() => setShowEventForm(true)}>
                <CalendarPlus size={16} aria-hidden="true" />
                Add Event
              </Button>
            ) : null}

            <div className="relative min-w-0 lg:order-2 lg:ml-auto lg:w-72">
              <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
              <input
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search events"
                className="h-10 w-full rounded-md border border-border bg-white pl-9 pr-3 text-sm outline-none focus:border-gra-blue focus:ring-2 focus:ring-blue-100"
              />
            </div>

            <div className="relative w-full shrink-0 lg:order-3 lg:w-40">
              <ListFilter className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
              <select
                aria-label="Status filter"
                value={statusFilter}
                onChange={(event) => setStatusFilter(event.target.value as EventStatus | "all")}
                className="h-10 w-full rounded-md border border-border bg-white pl-9 pr-8 text-sm outline-none focus:border-gra-blue focus:ring-2 focus:ring-blue-100"
              >
                <option value="all">All status</option>
                <option value="draft">Draft</option>
                <option value="confirmed">Approved</option>
                <option value="completed">Completed</option>
                <option value="cancelled">Cancelled</option>
              </select>
            </div>
          </div>
        </div>

        <div className="grid shrink-0 grid-cols-7 border-b border-border bg-slate-50 text-center text-xs font-semibold text-slate-500">
          {weekdays.map((day) => (
            <div key={day} className="border-r border-border px-2 py-2 last:border-r-0">
              {day}
            </div>
          ))}
        </div>

        <div data-testid="calendar-grid" className="grid min-h-0 flex-1 auto-rows-fr grid-cols-7">
          {grid.map((cell) => {
            const dateLabel = formatAccraDateLabel(cell.isoDate);
            const openDayEvents = () => setSelectedDay({ dateLabel, events: cell.events });
            const isInteractiveDay = cell.events.length > 0;
            const previewEvents = cell.events.slice(0, 3);

            return (
              <div
                key={cell.isoDate}
                data-testid={`calendar-day-${cell.isoDate}`}
                role={isInteractiveDay ? "button" : undefined}
                tabIndex={isInteractiveDay ? 0 : undefined}
                aria-label={
                  isInteractiveDay
                    ? `Open events on ${dateLabel}, ${cell.events.length} event${cell.events.length === 1 ? "" : "s"}`
                    : undefined
                }
                className={cn(
                  "relative min-h-0 overflow-hidden border-b border-r border-border bg-white p-2 last:border-r-0",
                  !cell.isCurrentMonth && "bg-slate-50 text-slate-400",
                  isInteractiveDay &&
                    "cursor-pointer transition hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-gra-blue",
                )}
                onClick={isInteractiveDay ? openDayEvents : undefined}
                onKeyDown={
                  isInteractiveDay
                    ? (event) => {
                        if (event.key === "Enter" || event.key === " ") {
                          event.preventDefault();
                          openDayEvents();
                        }
                      }
                    : undefined
                }
              >
                <div className="mb-1 min-h-6">
                  <span className={cn("text-xs font-semibold", cell.isCurrentMonth ? "text-slate-700" : "text-slate-400")}>
                    {cell.day}
                  </span>
                </div>
                {cell.events.length > 1 ? (
                  <div data-testid={`calendar-event-stack-${cell.isoDate}`} className="relative mt-1 h-[4.25rem] pr-3">
                    {previewEvents.map((event, index) => {
                      const spanPosition = getEventSpanPosition(event, cell.isoDate);
                      const isMultiDay = spanPosition !== "single";

                      return (
                        <div
                          key={event.id}
                          aria-label={`${event.title}, ${event.venue}`}
                          data-testid={
                            isMultiDay
                              ? `calendar-event-span-${event.id}-${cell.isoDate}`
                              : `calendar-event-stack-card-${event.id}`
                          }
                          className={cn(
                            "absolute block border-l-4 px-2 py-1 text-left text-[10px] font-medium leading-tight text-slate-800 shadow-sm ring-1 ring-white/80 transition hover:shadow-md 2xl:text-[11px]",
                            statusAccent[event.status],
                            getEventSpanClass(spanPosition),
                          )}
                          style={{
                            left: `${index * 7}px`,
                            right: `${(previewEvents.length - index - 1) * 5}px`,
                            top: `${index * 8}px`,
                            zIndex: index + 1,
                          }}
                        >
                          <span className="block truncate">{event.title}</span>
                          <span className="block truncate text-[10px] text-slate-500">{formatAccraTime(event.startsAt)}</span>
                          <span className="block truncate text-[10px] text-slate-500">{event.venue}</span>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="space-y-1">
                    {cell.events.map((event) => {
                      const spanPosition = getEventSpanPosition(event, cell.isoDate);
                      const isMultiDay = spanPosition !== "single";

                      return (
                        <div
                          key={event.id}
                          aria-label={`${event.title}, ${event.venue}`}
                          data-testid={
                            isMultiDay ? `calendar-event-span-${event.id}-${cell.isoDate}` : `calendar-event-${event.id}`
                          }
                          className={cn(
                            "block w-full border-l-4 px-2 py-1 text-left text-[10px] font-medium leading-tight text-slate-800 transition hover:shadow-sm 2xl:text-[11px]",
                            statusAccent[event.status],
                            getEventSpanClass(spanPosition),
                          )}
                        >
                          <span className="block truncate">{event.title}</span>
                          <span className="block truncate text-[10px] text-slate-500">{formatAccraTime(event.startsAt)}</span>
                          <span className="block truncate text-[10px] text-slate-500">{event.venue}</span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {canCreateEvent && showEventForm ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4">
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="add-event-title"
            className="w-full max-w-3xl rounded-lg border border-border bg-white shadow-xl"
          >
            <div className="flex items-center justify-between border-b border-border p-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.12em] text-slate-500">New Calendar Record</p>
                <h2 id="add-event-title" className="mt-1 text-lg font-semibold text-slate-950">
                  Add Event
                </h2>
              </div>
              <button
                type="button"
                aria-label="Close event form"
                className="flex h-9 w-9 items-center justify-center rounded-md text-slate-500 transition hover:bg-surface-muted"
                onClick={() => setShowEventForm(false)}
              >
                <X size={18} aria-hidden="true" />
              </button>
            </div>
            <form action={createEventAction} data-testid="event-create-form" className="grid gap-4 p-4 md:grid-cols-2">
              <label className="space-y-1 text-sm font-medium text-slate-700">
                <span>Event Title</span>
                <input name="title" placeholder="Event title" className="h-10 w-full rounded-md border border-border px-3 text-sm font-normal" required />
              </label>
              <label className="space-y-1 text-sm font-medium text-slate-700">
                <span>Venue</span>
                <input name="venue" placeholder="Venue" className="h-10 w-full rounded-md border border-border px-3 text-sm font-normal" required />
              </label>
              <input type="hidden" name="status" value="draft" />
              <label className="space-y-1 text-sm font-medium text-slate-700">
                <span>Start</span>
                <input name="startsAt" type="datetime-local" defaultValue={startDefault} className="h-10 w-full rounded-md border border-border px-3 text-sm font-normal" required />
              </label>
              <label className="space-y-1 text-sm font-medium text-slate-700">
                <span>End</span>
                <input name="endsAt" type="datetime-local" defaultValue={endDefault} className="h-10 w-full rounded-md border border-border px-3 text-sm font-normal" required />
              </label>
              <label className="space-y-1 text-sm font-medium text-slate-700 md:col-span-2">
                <span>Description</span>
                <textarea name="description" placeholder="Description" className="min-h-24 w-full rounded-md border border-border px-3 py-2 text-sm font-normal" required />
              </label>
              <div className="flex justify-end gap-2 border-t border-border pt-4 md:col-span-2">
                <Button type="button" variant="secondary" onClick={() => setShowEventForm(false)}>
                  Cancel
                </Button>
                <Button type="submit">
                  <CalendarPlus size={16} aria-hidden="true" />
                  Save Event
                </Button>
              </div>
            </form>
          </section>
        </div>
      ) : null}

      {selectedDay ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4">
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="day-events-title"
            className="w-full max-w-lg rounded-lg border border-border bg-white shadow-xl"
          >
            <div className="flex items-center justify-between border-b border-border p-4">
              <div>
                <div className="flex items-center gap-2">
                  <p className="text-xs font-semibold uppercase tracking-[0.12em] text-slate-500">Day Schedule</p>
                  <span
                    data-testid="day-schedule-count"
                    className="rounded-md border border-blue-100 bg-blue-50 px-2 py-0.5 text-xs font-semibold text-gra-blue"
                  >
                    {selectedDay.events.length}
                  </span>
                </div>
                <h2 id="day-events-title" className="mt-1 text-lg font-semibold text-slate-950">
                  Events on {selectedDay.dateLabel}
                </h2>
              </div>
              <button
                type="button"
                aria-label="Close day events"
                className="flex h-9 w-9 items-center justify-center rounded-md text-slate-500 transition hover:bg-surface-muted"
                onClick={() => setSelectedDay(null)}
              >
                <X size={18} aria-hidden="true" />
              </button>
            </div>
            <div data-testid="day-schedule-list" className="max-h-[min(70dvh,32rem)] space-y-2 overflow-y-auto p-4">
              {selectedDay.events.map((event) => (
                <Link
                  key={event.id}
                  href={`/events/${event.id}`}
                  aria-label={`${event.title}, ${event.venue}`}
                  className={cn(
                    "block rounded-md border-l-4 px-3 py-2 text-sm transition hover:shadow-sm",
                    statusAccent[event.status],
                  )}
                >
                  <span className="block font-semibold text-slate-900">{event.title}</span>
                  <span className="mt-1 block text-xs text-slate-600">
                    {formatAccraTime(event.startsAt)} - {event.venue}
                  </span>
                </Link>
              ))}
            </div>
          </section>
        </div>
      ) : null}
    </div>
  );
}
