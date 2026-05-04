import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const sectionsPageSource = readFileSync("src/app/(app)/admin/sections/page.tsx", "utf8");
const sectionsClientSource = readFileSync("src/components/admin/sections-admin-client.tsx", "utf8");
const actionsSource = readFileSync("src/app/actions/events.ts", "utf8");

describe("sections settings page source", () => {
  it("renders section settings with edit then save controls and delete support", () => {
    expect(sectionsClientSource).toContain("updateSectionAction");
    expect(sectionsClientSource).toContain("deleteSectionAction");
    expect(sectionsClientSource).toContain("Edit");
    expect(sectionsClientSource).toContain("Save Section");
    expect(sectionsClientSource).toContain("Cancel Edit");
    expect(sectionsClientSource).toContain("setEditingSectionId(null)");
    expect(sectionsClientSource).toContain("Delete");
    expect(sectionsClientSource).not.toContain("Restore Section");
    expect(sectionsClientSource).not.toContain("SectionStatus");
    expect(sectionsClientSource).not.toContain(">Status<");
  });

  it("wires section server actions for update and delete", () => {
    expect(actionsSource).toContain("updateSectionAction");
    expect(actionsSource).toContain("deleteSectionAction");
  });

  it("uses a table with a top-right add section modal", () => {
    expect(sectionsPageSource).toContain("SectionsAdminClient");
    expect(sectionsClientSource).toContain("<table");
    expect(sectionsClientSource).toContain("hidden md:block");
    expect(sectionsClientSource).toContain("md:hidden");
    expect(sectionsClientSource).toContain('role="dialog"');
    expect(sectionsClientSource).toContain("New Section");
    expect(sectionsClientSource).toContain("Add Section");
  });

  it("renders mobile section cards as summaries until edit mode is opened", () => {
    expect(sectionsClientSource).toContain("section-mobile-summary");
    expect(sectionsClientSource).toContain("section-mobile-edit");
    expect(sectionsClientSource).toContain("isEditing ? (");
    expect(sectionsClientSource).not.toContain(">Section</p>");
  });

  it("exposes section color pickers for create and update forms", () => {
    expect(sectionsClientSource).toContain(">Color<");
    expect(sectionsClientSource).toContain('type="color"');
    expect(sectionsClientSource).toContain('name="color"');
    expect(sectionsClientSource).toContain("defaultValue={section.color}");
    expect(sectionsClientSource).toContain('defaultValue="#0756a5"');
  });

  it("renames the add-section field label to Section", () => {
    expect(sectionsClientSource).toContain("<span>Section</span>");
    expect(sectionsClientSource).not.toContain("Section name");
  });

  it("supports searching sections from one responsive toolbar", () => {
    expect(sectionsClientSource).toContain("searchQuery");
    expect(sectionsClientSource).toContain("filteredSections");
    expect(sectionsClientSource).toContain('aria-label="Search sections"');
    expect(sectionsClientSource).toContain('placeholder="Search sections"');
    expect(sectionsClientSource).toContain("filteredSections.map");
    expect(sectionsClientSource).toContain("md:flex-row md:items-center md:justify-between");
    expect(sectionsClientSource).toContain("md:w-auto md:items-center");
  });
});
