"use client";

import { Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";

export function DeleteEventForm({
  eventId,
  action,
}: {
  eventId: string;
  action: (formData: FormData) => Promise<void>;
}) {
  return (
    <form
      action={action}
      onSubmit={(event) => {
        if (!window.confirm("Delete this event from the calendar? This cannot be undone.")) {
          event.preventDefault();
        }
      }}
    >
      <input type="hidden" name="eventId" value={eventId} />
      <Button type="submit" variant="danger" className="w-full">
        <Trash2 size={16} aria-hidden="true" />
        Delete Event
      </Button>
    </form>
  );
}
