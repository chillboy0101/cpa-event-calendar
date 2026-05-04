import { z } from "zod";
import { eventStatuses, type EventStatus } from "@/lib/types";

export const eventStatusOptions = [...eventStatuses];

const localDateTimeSchema = z
  .string()
  .min(1, "Date and time is required")
  .regex(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/, "Use a valid date and time");

export const createEventInputSchema = z
  .object({
    title: z.string().trim().min(3, "Event title must be at least 3 characters").max(160),
    type: z.string().trim().min(2, "Event type is required").max(80).default("Calendar Event"),
    venue: z.string().trim().min(2, "Venue is required").max(160),
    startsAt: localDateTimeSchema,
    endsAt: localDateTimeSchema,
    description: z.string().trim().min(3, "Description is required").max(2000),
    status: z.enum(eventStatuses).default("draft"),
  })
  .refine((data) => new Date(data.endsAt).getTime() > new Date(data.startsAt).getTime(), {
    message: "End time must be after start time",
    path: ["endsAt"],
  });

export type CreateEventInput = z.infer<typeof createEventInputSchema>;

export type EventApprovalState = {
  label: string;
  actorLabel: string;
  timestamp: string | null;
  summary: string;
  tone: "neutral" | "success" | "warning" | "danger";
};

export function getEventApprovalState(event: {
  status: EventStatus;
  confirmedAt?: string | null;
  confirmedByName?: string | null;
}): EventApprovalState {
  if (event.status === "draft") {
    return {
      label: "Awaiting approval",
      actorLabel: "Not approved yet",
      timestamp: null,
      summary: "This event is still a draft and has not been approved in the system.",
      tone: "warning",
    };
  }

  if (event.status === "confirmed") {
    return {
      label: "Approved",
      actorLabel: event.confirmedByName ?? "Unknown approver",
      timestamp: event.confirmedAt ?? null,
      summary: "This event has been approved and can proceed.",
      tone: "success",
    };
  }

  if (event.status === "completed") {
    return {
      label: "Completed after approval",
      actorLabel: event.confirmedByName ?? "Unknown approver",
      timestamp: event.confirmedAt ?? null,
      summary: "This event was approved and has been marked complete.",
      tone: "neutral",
    };
  }

  return {
    label: "Cancelled",
    actorLabel: event.confirmedByName ?? "Approval not active",
    timestamp: event.confirmedAt ?? null,
    summary: "This event is cancelled and no longer active for execution.",
    tone: "danger",
  };
}

export function assertAllowedTransition(current: EventStatus, next: EventStatus): EventStatus {
  if (current === next) return next;
  if (current === "cancelled") {
    throw new Error("Cancelled events cannot be reactivated.");
  }
  if (current === "completed") {
    throw new Error("Completed events cannot be changed.");
  }

  const allowed: Record<EventStatus, EventStatus[]> = {
    draft: ["confirmed", "cancelled"],
    confirmed: ["completed", "cancelled"],
    completed: [],
    cancelled: [],
  };

  if (!allowed[current].includes(next)) {
    throw new Error(`Events cannot move from ${current} to ${next}.`);
  }

  return next;
}

export function localDateTimeToUtcIso(value: string): string {
  return new Date(value).toISOString();
}
