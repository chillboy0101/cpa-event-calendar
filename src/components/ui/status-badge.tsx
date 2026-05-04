import type { EventStatus } from "@/lib/types";
import { cn } from "@/lib/utils";

const statusClass: Record<EventStatus, string> = {
  draft: "bg-slate-100 text-slate-700 ring-slate-200",
  confirmed: "bg-green-50 text-green-700 ring-green-200",
  completed: "bg-blue-50 text-blue-700 ring-blue-200",
  cancelled: "bg-red-50 text-red-700 ring-red-200",
};

export function StatusBadge({ status }: { status: EventStatus }) {
  return (
    <span className={cn("inline-flex rounded-md px-2 py-1 text-xs font-semibold capitalize ring-1", statusClass[status])}>
      {status}
    </span>
  );
}
