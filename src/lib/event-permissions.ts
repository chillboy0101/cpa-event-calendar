import type { CalendarEventDetail, SessionUser } from "@/lib/types";

type DeletableEvent = Pick<CalendarEventDetail, "ownerId" | "status">;

export function canDeleteEvent(
  user: Pick<SessionUser, "id" | "role"> | null | undefined,
  event: DeletableEvent,
): boolean {
  if (!user?.id) return false;

  if (event.status === "draft") {
    return event.ownerId === user.id;
  }

  return user.role === "admin";
}
