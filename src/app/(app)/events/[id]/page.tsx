import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, CheckCircle2, ClipboardCheck, FileLock2, ShieldCheck } from "lucide-react";
import {
  addRemarkAction,
  deleteEventAction,
  updateEventStatusAction,
} from "@/app/actions/events";
import { DeleteEventForm } from "@/components/events/delete-event-form";
import { EvidenceUploadForm } from "@/components/events/evidence-upload-form";
import { SectionRecordsClient } from "@/components/events/section-records-client";
import { Button } from "@/components/ui/button";
import { requireCurrentUser } from "@/lib/auth/session";
import { formatAccraDateTime } from "@/lib/calendar";
import { getEventDetail, listActiveSections, listEventDetails } from "@/lib/data/store";
import { canDeleteEvent } from "@/lib/event-permissions";
import { getEventApprovalState } from "@/lib/events";
import { canPerform } from "@/lib/rbac";
import type { EventStatus } from "@/lib/types";

export default async function EventPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await requireCurrentUser();
  const { id } = await params;
  const [event, activeSections, allEvents] = await Promise.all([getEventDetail(id), listActiveSections(), listEventDetails()]);

  if (!event) notFound();

  const approval = getEventApprovalState(event);
  const showWorkflowControls = canPerform(user, "confirm:event");
  const showDeleteEvent = canDeleteEvent(user, event);
  const eventDayKey = event.startsAt.slice(0, 10);
  const sameDayEvents = allEvents.filter((item) => item.startsAt.slice(0, 10) === eventDayKey);

  return (
    <div className="mx-auto max-w-6xl space-y-4">
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <Link href="/calendar" className="inline-flex items-center gap-2 text-sm font-semibold text-gra-blue hover:underline">
          <ArrowLeft size={16} aria-hidden="true" />
          Calendar
        </Link>
        {sameDayEvents.length > 1 ? (
          <div className="flex flex-col gap-2 text-sm md:items-end">
            <span className="text-xs font-semibold uppercase tracking-[0.12em] text-slate-500">Other events this day</span>
            <div className="flex max-w-full gap-2 overflow-x-auto pb-1 md:max-w-xl md:justify-end">
              {sameDayEvents.map((item) =>
                item.id === event.id ? (
                  <span
                    key={item.id}
                    className="inline-flex h-9 shrink-0 items-center rounded-md bg-gra-blue px-3 text-xs font-semibold text-white"
                  >
                    {item.title}
                  </span>
                ) : (
                  <Link
                    key={item.id}
                    href={`/events/${item.id}`}
                    className="inline-flex h-9 shrink-0 items-center rounded-md border border-border bg-white px-3 text-xs font-semibold text-slate-700 shadow-sm transition hover:border-gra-blue hover:text-gra-blue"
                  >
                    {item.title}
                  </Link>
                ),
              )}
            </div>
          </div>
        ) : null}
      </div>

      <section className="rounded-lg border border-border bg-white p-5 shadow-sm">
        <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-slate-500">Event Title</p>
            <h1 className="mt-2 text-2xl font-semibold leading-tight text-slate-950">{event.title}</h1>
            <p className="mt-2 text-sm text-slate-500">{event.venue}</p>
          </div>
        </div>
      </section>

      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-4">
          <section className="rounded-lg border border-border bg-white p-5 shadow-sm">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-surface-muted text-gra-blue">
                <ShieldCheck size={20} aria-hidden="true" />
              </div>
              <div className="min-w-0 flex-1">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <p className="text-xs font-semibold uppercase tracking-[0.12em] text-slate-500">System Approval</p>
                    <h2 className="mt-1 text-lg font-semibold text-slate-950">{approval.label}</h2>
                  </div>
                </div>
                <p className="mt-3 text-sm leading-6 text-slate-700">{approval.summary}</p>
                <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
                  <div className="rounded-md bg-surface-muted p-3">
                    <dt className="text-slate-500">Approved By</dt>
                    <dd className="mt-1 font-semibold text-slate-900">{approval.actorLabel}</dd>
                  </div>
                  <div className="rounded-md bg-surface-muted p-3">
                    <dt className="text-slate-500">Approval Time</dt>
                    <dd className="mt-1 font-semibold text-slate-900">
                      {approval.timestamp ? formatAccraDateTime(approval.timestamp) : "No approval timestamp"}
                    </dd>
                  </div>
                </dl>
              </div>
            </div>
          </section>

          <section className="rounded-lg border border-border bg-white p-5 shadow-sm">
            <div className="mb-4 flex items-center gap-2">
              <ClipboardCheck size={18} className="text-gra-blue" aria-hidden="true" />
              <h2 className="text-sm font-semibold text-slate-950">Event Record</h2>
            </div>
            <dl className="grid gap-3 text-sm sm:grid-cols-2">
              <div className="rounded-md bg-surface-muted p-3">
                <dt className="text-slate-500">Event Type</dt>
                <dd className="mt-1 font-semibold text-slate-900">{event.type}</dd>
              </div>
              <div className="rounded-md bg-surface-muted p-3">
                <dt className="text-slate-500">Start</dt>
                <dd className="mt-1 font-semibold text-slate-900">{formatAccraDateTime(event.startsAt)}</dd>
              </div>
              <div className="rounded-md bg-surface-muted p-3">
                <dt className="text-slate-500">End</dt>
                <dd className="mt-1 font-semibold text-slate-900">{formatAccraDateTime(event.endsAt)}</dd>
              </div>
              <div className="rounded-md bg-surface-muted p-3">
                <dt className="text-slate-500">Owner</dt>
                <dd className="mt-1 font-semibold text-slate-900">{event.ownerName}</dd>
              </div>
              <div className="rounded-md bg-surface-muted p-3">
                <dt className="text-slate-500">Created</dt>
                <dd className="mt-1 font-semibold text-slate-900">{formatAccraDateTime(event.createdAt)}</dd>
              </div>
            </dl>
            <div className="mt-4">
              <h3 className="text-sm font-semibold text-slate-950">Description</h3>
              <p className="mt-2 text-sm leading-6 text-slate-700">{event.description}</p>
            </div>
          </section>

          <SectionRecordsClient eventId={event.id} remarks={event.remarks} sections={activeSections} currentUser={user} />

          <section className="rounded-lg border border-border bg-white p-5 shadow-sm">
            <h2 className="text-sm font-semibold text-slate-950">Private Files</h2>
            <div className="mt-3 space-y-2">
              {event.attachments.map((attachment) => (
                <div key={attachment.id} className="flex items-center justify-between rounded-md border border-border p-3">
                  <div className="flex items-center gap-3">
                    <FileLock2 size={18} className="text-gra-blue" aria-hidden="true" />
                    <div>
                      <p className="text-sm font-semibold text-slate-900">{attachment.name}</p>
                      <p className="text-xs text-slate-500">{attachment.kind} - {Math.round(attachment.bytes / 1024)} KB</p>
                    </div>
                  </div>
                  <span className="text-xs font-semibold text-slate-500">Private</span>
                </div>
              ))}
              {event.attachments.length === 0 ? (
                <p className="rounded-md border border-dashed border-border p-4 text-sm text-slate-500">No files recorded.</p>
              ) : null}
            </div>
          </section>
        </div>

        <aside className="space-y-4 xl:sticky xl:top-20 xl:self-start">
          {showWorkflowControls ? (
            <section className="rounded-lg border border-border bg-white p-4 shadow-sm">
              <h2 className="text-sm font-semibold text-slate-950">Workflow Controls</h2>
              <div className="mt-3 flex flex-wrap gap-2">
                {event.status === "draft" ? <StatusButton eventId={event.id} status="confirmed" label="Approve" /> : null}
                {event.status === "confirmed" ? <StatusButton eventId={event.id} status="completed" label="Complete" /> : null}
                {event.status !== "cancelled" && event.status !== "completed" ? (
                  <StatusButton eventId={event.id} status="cancelled" label="Cancel" danger />
                ) : null}
                {event.status === "completed" || event.status === "cancelled" ? (
                  <p className="text-sm text-slate-500">No pending workflow action.</p>
                ) : null}
              </div>
            </section>
          ) : null}

          {showDeleteEvent ? (
            <section className="rounded-lg border border-border bg-white p-4 shadow-sm">
              <h2 className="text-sm font-semibold text-slate-950">Delete Event</h2>
              <p className="mt-2 text-sm leading-6 text-slate-600">
                Draft events can be deleted by their creator. Approved, completed, or cancelled events can be deleted by admins.
              </p>
              <div className="mt-3">
                <DeleteEventForm eventId={event.id} action={deleteEventAction} />
              </div>
            </section>
          ) : null}

          {canPerform(user, "add:remark") ? (
            <form action={addRemarkAction} className="space-y-3 rounded-lg border border-border bg-white p-4 shadow-sm">
              <h2 className="text-sm font-semibold text-slate-950">Add Section Record</h2>
              <input type="hidden" name="eventId" value={event.id} />
              <select name="sectionId" className="h-10 w-full rounded-md border border-border bg-white px-3 text-sm" required>
                {activeSections.map((section) => (
                  <option key={section.id} value={section.id}>
                    {section.name}
                  </option>
                ))}
              </select>
              <textarea name="body" className="min-h-24 w-full rounded-md border border-border px-3 py-2 text-sm" required />
              <Button type="submit" className="w-full">
                <CheckCircle2 size={16} aria-hidden="true" />
                Submit Record
              </Button>
            </form>
          ) : null}

          {canPerform(user, "upload:attachment") ? (
            <EvidenceUploadForm eventId={event.id} />
          ) : null}
        </aside>
      </div>
    </div>
  );
}

function StatusButton({
  eventId,
  status,
  label,
  danger = false,
}: {
  eventId: string;
  status: EventStatus;
  label: string;
  danger?: boolean;
}) {
  return (
    <form action={updateEventStatusAction}>
      <input type="hidden" name="eventId" value={eventId} />
      <input type="hidden" name="status" value={status} />
      <Button type="submit" variant={danger ? "danger" : "secondary"}>{label}</Button>
    </form>
  );
}
