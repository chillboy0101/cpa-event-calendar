"use client";

import { Paperclip, UploadCloud } from "lucide-react";
import { useId, useState } from "react";
import { uploadAttachmentAction } from "@/app/actions/events";
import { Button } from "@/components/ui/button";

type EvidenceUploadFormProps = {
  eventId: string;
};

export function EvidenceUploadForm({ eventId }: EvidenceUploadFormProps) {
  const inputId = useId();
  const [fileName, setFileName] = useState("");

  return (
    <form action={uploadAttachmentAction} className="space-y-3 rounded-lg border border-border bg-white p-4 shadow-sm">
      <h2 className="text-sm font-semibold text-slate-950">Evidence File</h2>
      <input type="hidden" name="eventId" value={eventId} />
      <input
        id={inputId}
        name="attachment"
        type="file"
        accept=".pdf,.docx,.xlsx,.pptx,.jpg,.jpeg,.png,.webp,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.openxmlformats-officedocument.presentationml.presentation,image/jpeg,image/png,image/webp"
        className="sr-only"
        onChange={(event) => setFileName(event.currentTarget.files?.[0]?.name ?? "")}
        required
      />
      <label
        htmlFor={inputId}
        className="flex min-h-12 cursor-pointer items-center gap-3 rounded-md border border-border bg-white px-3 text-sm transition hover:bg-surface-muted focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-gra-blue"
      >
        <Paperclip size={18} className="shrink-0 text-gra-blue" aria-hidden="true" />
        <span className="min-w-0 flex-1 truncate font-medium text-slate-700">
          {fileName || "Select evidence file"}
        </span>
      </label>
      <Button
        type="submit"
        className="w-full disabled:cursor-not-allowed disabled:opacity-60"
        disabled={!fileName}
      >
        <UploadCloud size={16} aria-hidden="true" />
        Save Selected File
      </Button>
    </form>
  );
}
