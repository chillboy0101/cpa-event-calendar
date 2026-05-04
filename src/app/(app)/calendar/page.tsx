import { CalendarClient } from "@/components/calendar/calendar-client";
import { getCurrentUser } from "@/lib/auth/session";
import { listEventDetails } from "@/lib/data/store";

export default async function CalendarPage() {
  const user = await getCurrentUser();
  const events = await listEventDetails();

  return <CalendarClient events={events} user={user} />;
}
