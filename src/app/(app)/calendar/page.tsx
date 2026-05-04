import { CalendarClient } from "@/components/calendar/calendar-client";
import { requireCurrentUser } from "@/lib/auth/session";
import { listEventDetails } from "@/lib/data/store";

export default async function CalendarPage() {
  const user = await requireCurrentUser();
  const events = await listEventDetails();

  return <CalendarClient events={events} user={user} />;
}
