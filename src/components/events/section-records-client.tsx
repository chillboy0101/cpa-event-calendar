"use client";

import { Edit, Save, Trash2, X } from "lucide-react";
import { useState } from "react";
import { deleteRemarkAction, updateRemarkAction } from "@/app/actions/events";
import { Button } from "@/components/ui/button";
import { formatAccraDateTime } from "@/lib/calendar";
import type { EventRemark, Section, SessionUser } from "@/lib/types";

type SectionRecordsClientProps = {
  eventId: string;
  remarks: EventRemark[];
  sections: Section[];
  currentUser: SessionUser | null;
};

export function SectionRecordsClient({
  eventId,
  remarks,
  sections,
  currentUser,
}: SectionRecordsClientProps) {
  const [editingRemarkId, setEditingRemarkId] = useState<string | null>(null);

  return (
    <section className="rounded-lg border border-border bg-white p-5 shadow-sm">
      <h2 className="text-sm font-semibold text-slate-950">Section Approvals And Records</h2>
      <div className="mt-3 space-y-2">
        {remarks.map((remark) => {
          const canManageRecord = currentUser?.role === "admin" || remark.authorId === currentUser?.id;
          const isEditing = editingRemarkId === remark.id;
          const updateFormId = `update-section-record-${remark.id}`;
          const availableSections = sections.some((section) => section.id === remark.sectionId)
            ? sections
            : [
                {
                  id: remark.sectionId,
                  name: remark.sectionName,
                  color: remark.sectionColor,
                  description: null,
                  isActive: true,
                },
                ...sections,
              ];

          return (
            <article
              key={remark.id}
              className="rounded-md border-l-4 bg-slate-50 p-4"
              style={{ borderLeftColor: remark.sectionColor }}
            >
              {isEditing ? (
                <div className="space-y-3">
                  <form
                    id={updateFormId}
                    action={updateRemarkAction}
                    onSubmit={() => window.setTimeout(() => setEditingRemarkId(null), 0)}
                  >
                    <input type="hidden" name="eventId" value={eventId} />
                    <input type="hidden" name="remarkId" value={remark.id} />
                  </form>
                  <label className="block space-y-1 text-sm font-medium text-slate-700">
                    <span>Section</span>
                    <select
                      form={updateFormId}
                      name="sectionId"
                      defaultValue={remark.sectionId}
                      className="h-10 w-full rounded-md border border-border bg-white px-3 text-sm font-normal"
                      required
                    >
                      {availableSections.map((section) => (
                        <option key={section.id} value={section.id}>
                          {section.name}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label className="block space-y-1 text-sm font-medium text-slate-700">
                    <span>Record</span>
                    <textarea
                      form={updateFormId}
                      name="body"
                      defaultValue={remark.body}
                      className="min-h-24 w-full rounded-md border border-border px-3 py-2 text-sm font-normal"
                      required
                    />
                  </label>
                  <div className="flex flex-wrap gap-2">
                    <Button form={updateFormId} type="submit" variant="secondary" className="h-10 px-3">
                      <Save size={15} aria-hidden="true" />
                      Save Record
                    </Button>
                    <Button type="button" variant="secondary" className="h-10 px-3" onClick={() => setEditingRemarkId(null)}>
                      <X size={15} aria-hidden="true" />
                      Cancel
                    </Button>
                    <DeleteRecordForm eventId={eventId} remarkId={remark.id} />
                  </div>
                </div>
              ) : (
                <>
                  <div className="flex items-start justify-between gap-3">
                    <p className="text-xs font-bold uppercase text-slate-700">{remark.sectionName}</p>
                    <time className="text-xs text-slate-500">{formatAccraDateTime(remark.createdAt)}</time>
                  </div>
                  <p className="mt-2 text-sm text-slate-700">{remark.body}</p>
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs text-slate-500">Recorded by {remark.authorName}</p>
                    {canManageRecord ? (
                      <div className="flex flex-wrap gap-2">
                        <Button type="button" variant="secondary" className="h-9 px-3" onClick={() => setEditingRemarkId(remark.id)}>
                          <Edit size={15} aria-hidden="true" />
                          Edit
                        </Button>
                        <DeleteRecordForm eventId={eventId} remarkId={remark.id} />
                      </div>
                    ) : null}
                  </div>
                </>
              )}
            </article>
          );
        })}
        {remarks.length === 0 ? (
          <p className="rounded-md border border-dashed border-border p-4 text-sm text-slate-500">
            No section approvals or records have been added.
          </p>
        ) : null}
      </div>
    </section>
  );
}

function DeleteRecordForm({ eventId, remarkId }: { eventId: string; remarkId: string }) {
  return (
    <form action={deleteRemarkAction}>
      <input type="hidden" name="eventId" value={eventId} />
      <input type="hidden" name="remarkId" value={remarkId} />
      <Button type="submit" variant="danger" className="h-9 px-3">
        <Trash2 size={15} aria-hidden="true" />
        Delete
      </Button>
    </form>
  );
}
