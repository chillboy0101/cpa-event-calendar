"use client";

import { Edit, Plus, Save, Search, Trash2, X } from "lucide-react";
import { useState } from "react";
import {
  createSectionAction,
  deleteSectionAction,
  updateSectionAction,
} from "@/app/actions/events";
import { Button } from "@/components/ui/button";
import type { Section } from "@/lib/types";

export function SectionsAdminClient({ sections }: { sections: Section[] }) {
  const [isAddingSection, setIsAddingSection] = useState(false);
  const [editingSectionId, setEditingSectionId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const normalizedSearchQuery = searchQuery.trim().toLowerCase();
  const filteredSections = sections.filter((section) => {
    if (!normalizedSearchQuery) return true;

    return [section.name, section.description ?? "", section.color].some((value) =>
      value.toLowerCase().includes(normalizedSearchQuery),
    );
  });
  const sectionCountLabel = normalizedSearchQuery ? `${filteredSections.length} of ${sections.length} records` : `${sections.length} records`;

  return (
    <section className="rounded-lg border border-border bg-white shadow-sm">
      <div className="flex flex-col gap-3 border-b border-border p-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="text-lg font-semibold text-slate-950">Sections</h1>
          <p className="text-sm text-slate-500">{sectionCountLabel}</p>
        </div>
        <div className="flex w-full flex-col gap-2 sm:flex-row md:w-auto md:items-center">
          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
            <input
              aria-label="Search sections"
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              placeholder="Search sections"
              className="h-10 w-full rounded-md border border-border bg-white pl-9 pr-3 text-sm outline-none focus:border-gra-blue focus:ring-2 focus:ring-blue-100"
            />
          </div>
          <Button className="h-10 w-full sm:w-auto" onClick={() => setIsAddingSection(true)}>
            <Plus size={16} aria-hidden="true" />
            Add Section
          </Button>
        </div>
      </div>

      <div className="hidden md:block p-4">
        <table className="w-full table-fixed border-collapse text-left text-sm">
          <thead className="bg-slate-50 text-xs font-semibold uppercase text-slate-500">
            <tr>
              <th className="w-[25%] border-b border-border px-3 py-3">Section</th>
              <th className="w-[12%] border-b border-border px-3 py-3">Color</th>
              <th className="w-[39%] border-b border-border px-3 py-3">Description</th>
              <th className="w-[24%] border-b border-border px-3 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {filteredSections.map((section) => {
              const updateFormId = `update-section-desktop-${section.id}`;
              const isEditing = editingSectionId === section.id;

              return (
                <tr key={`${section.id}-${isEditing ? "editing" : "viewing"}`} className="bg-white">
                  <td className="px-3 py-3 align-top">
                    <form id={updateFormId} action={updateSectionAction} />
                    <input form={updateFormId} type="hidden" name="sectionId" value={section.id} />
                    <input
                      form={updateFormId}
                      name="name"
                      defaultValue={section.name}
                      aria-label={`${section.name} name`}
                      className="h-10 w-full min-w-0 rounded-md border border-border px-3 text-sm disabled:bg-slate-50 disabled:text-slate-700"
                      disabled={!isEditing}
                      required
                    />
                  </td>
                  <td className="px-3 py-3 align-top">
                    <input
                      form={updateFormId}
                      type="color"
                      name="color"
                      defaultValue={section.color}
                      aria-label={`${section.name} section color`}
                      className="h-10 w-full min-w-14 cursor-pointer rounded-md border border-border bg-white p-1 disabled:cursor-default disabled:bg-slate-50"
                      disabled={!isEditing}
                    />
                  </td>
                  <td className="px-3 py-3 align-top">
                    <input
                      form={updateFormId}
                      name="description"
                      defaultValue={section.description ?? ""}
                      aria-label={`${section.name} section description`}
                      className="h-10 w-full min-w-0 rounded-md border border-border px-3 text-sm disabled:bg-slate-50 disabled:text-slate-700"
                      disabled={!isEditing}
                    />
                  </td>
                  <td className="px-3 py-3 text-right align-top">
                    <div className="flex flex-wrap justify-end gap-2">
                      {isEditing ? (
                        <>
                          <Button
                            form={updateFormId}
                            type="submit"
                            variant="secondary"
                            className="h-10 whitespace-nowrap px-3"
                            onClick={() => window.setTimeout(() => setEditingSectionId(null), 0)}
                          >
                            <Save size={15} aria-hidden="true" />
                            Save Section
                          </Button>
                          <Button
                            type="button"
                            variant="secondary"
                            className="h-10 whitespace-nowrap px-3"
                            onClick={() => setEditingSectionId(null)}
                          >
                            <X size={15} aria-hidden="true" />
                            Cancel Edit
                          </Button>
                        </>
                      ) : (
                        <Button
                          type="button"
                          variant="secondary"
                          className="h-10 whitespace-nowrap px-3"
                          onClick={() => setEditingSectionId(section.id)}
                        >
                          <Edit size={15} aria-hidden="true" />
                          Edit
                        </Button>
                      )}
                      <form action={deleteSectionAction}>
                        <input type="hidden" name="sectionId" value={section.id} />
                        <Button type="submit" variant="danger" className="h-10 whitespace-nowrap px-3">
                          <Trash2 size={15} aria-hidden="true" />
                          Delete
                        </Button>
                      </form>
                    </div>
                  </td>
                </tr>
              );
            })}
            {filteredSections.length === 0 ? (
              <tr>
                <td colSpan={4} className="px-3 py-8 text-center text-sm text-slate-500">
                  No sections found.
                </td>
              </tr>
            ) : null}
          </tbody>
        </table>
      </div>

      <div className="space-y-3 p-4 md:hidden">
        {filteredSections.map((section) => {
          const updateFormId = `update-section-mobile-${section.id}`;
          const isEditing = editingSectionId === section.id;

          return (
            <article key={section.id} className="rounded-lg border border-border bg-white p-3">
              <form id={updateFormId} action={updateSectionAction} />
              <input form={updateFormId} type="hidden" name="sectionId" value={section.id} />

              {isEditing ? (
                <div data-testid={`section-mobile-edit-${section.id}`} className="space-y-3">
                  <label className="block space-y-1 text-sm font-medium text-slate-700">
                    <span>Name</span>
                    <input
                      form={updateFormId}
                      name="name"
                      defaultValue={section.name}
                      aria-label={`${section.name} mobile name`}
                      className="h-10 w-full rounded-md border border-border px-3 text-sm font-normal"
                      required
                    />
                  </label>
                  <label className="block space-y-1 text-sm font-medium text-slate-700">
                    <span>Color</span>
                    <input
                      form={updateFormId}
                      type="color"
                      name="color"
                      defaultValue={section.color}
                      aria-label={`${section.name} mobile section color`}
                      className="h-10 w-full cursor-pointer rounded-md border border-border bg-white p-1"
                    />
                  </label>
                  <label className="block space-y-1 text-sm font-medium text-slate-700">
                    <span>Description</span>
                    <textarea
                      form={updateFormId}
                      name="description"
                      defaultValue={section.description ?? ""}
                      aria-label={`${section.name} mobile description`}
                      className="min-h-20 w-full rounded-md border border-border px-3 py-2 text-sm font-normal"
                    />
                  </label>
                  <div className="flex flex-wrap gap-2">
                    <Button
                      form={updateFormId}
                      type="submit"
                      variant="secondary"
                      className="h-10 whitespace-nowrap px-3"
                      onClick={() => window.setTimeout(() => setEditingSectionId(null), 0)}
                    >
                      <Save size={15} aria-hidden="true" />
                      Save Section
                    </Button>
                    <Button
                      type="button"
                      variant="secondary"
                      className="h-10 whitespace-nowrap px-3"
                      onClick={() => setEditingSectionId(null)}
                    >
                      <X size={15} aria-hidden="true" />
                      Cancel Edit
                    </Button>
                    <SectionDeleteForm sectionId={section.id} />
                  </div>
                </div>
              ) : (
                <div data-testid={`section-mobile-summary-${section.id}`}>
                  <div className="flex items-start justify-between gap-3">
                    <p className="min-w-0 text-base font-semibold text-slate-950">{section.name}</p>
                    <div className="h-8 w-12 shrink-0 rounded-md border border-border p-1">
                      <div className="h-full rounded-sm" style={{ backgroundColor: section.color }} />
                    </div>
                  </div>
                  <p className="mt-2 text-sm leading-6 text-slate-600">{section.description}</p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <Button
                      type="button"
                      variant="secondary"
                      className="h-10 whitespace-nowrap px-3"
                      onClick={() => setEditingSectionId(section.id)}
                    >
                      <Edit size={15} aria-hidden="true" />
                      Edit
                    </Button>
                    <SectionDeleteForm sectionId={section.id} />
                  </div>
                </div>
              )}
            </article>
          );
        })}
        {filteredSections.length === 0 ? (
          <p className="rounded-lg border border-dashed border-border px-3 py-8 text-center text-sm text-slate-500">
            No sections found.
          </p>
        ) : null}
      </div>

      {isAddingSection ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4">
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="add-section-title"
            className="w-full max-w-lg rounded-lg border border-border bg-white shadow-xl"
          >
            <div className="flex items-center justify-between border-b border-border p-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.12em] text-slate-500">New Section</p>
                <h2 id="add-section-title" className="mt-1 text-lg font-semibold text-slate-950">
                  Add Section
                </h2>
              </div>
              <button
                type="button"
                aria-label="Close section form"
                className="flex h-9 w-9 items-center justify-center rounded-md text-slate-500 transition hover:bg-surface-muted"
                onClick={() => setIsAddingSection(false)}
              >
                <X size={18} aria-hidden="true" />
              </button>
            </div>
            <form action={createSectionAction} className="space-y-3 p-4">
              <label className="space-y-1 text-sm font-medium text-slate-700">
                <span>Section</span>
                <input name="name" placeholder="Section" className="h-10 w-full rounded-md border border-border px-3 text-sm font-normal" required />
              </label>
              <label className="space-y-1 text-sm font-medium text-slate-700">
                <span>Color</span>
                <input
                  type="color"
                  name="color"
                  defaultValue="#0756a5"
                  aria-label="New section color"
                  className="h-10 w-full cursor-pointer rounded-md border border-border bg-white p-1"
                />
              </label>
              <label className="space-y-1 text-sm font-medium text-slate-700">
                <span>Description</span>
                <textarea
                  name="description"
                  placeholder="Description"
                  className="min-h-24 w-full rounded-md border border-border px-3 py-2 text-sm font-normal"
                />
              </label>
              <div className="flex justify-end gap-2 border-t border-border pt-4">
                <Button type="button" variant="secondary" onClick={() => setIsAddingSection(false)}>
                  Cancel
                </Button>
                <Button type="submit">
                  <Plus size={16} aria-hidden="true" />
                  Create Section
                </Button>
              </div>
            </form>
          </section>
        </div>
      ) : null}
    </section>
  );
}

function SectionDeleteForm({ sectionId }: { sectionId: string }) {
  return (
    <form action={deleteSectionAction}>
      <input type="hidden" name="sectionId" value={sectionId} />
      <Button type="submit" variant="danger" className="h-10 whitespace-nowrap px-3">
        <Trash2 size={15} aria-hidden="true" />
        Delete
      </Button>
    </form>
  );
}
