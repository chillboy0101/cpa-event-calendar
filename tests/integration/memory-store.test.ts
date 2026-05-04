import { describe, expect, it } from "vitest";
import { createMemoryStore } from "@/lib/data/memory-store";

describe("memory data store integration behavior", () => {
  it("seeds multiple same-day events so the month calendar can show stacked events", async () => {
    const store = createMemoryStore();
    const sameDayEvents = (await store.listEventDetails()).filter((event) => event.startsAt.startsWith("2026-05-07"));

    expect(sameDayEvents).toHaveLength(3);
    expect(sameDayEvents.map((event) => event.title)).toEqual([
      "Media Prep",
      "CPA Quarterly Meeting",
      "Stakeholder Briefing",
    ]);
  });

  it("creates a draft event, audits it, confirms it, and records a section remark", async () => {
    const store = createMemoryStore();
    const admin = store.seedUsers.admin;
    const section = store.seedSections[0];

    const created = await store.createEvent(
      {
        title: "CPA Quarterly Meeting",
        type: "Meeting",
        venue: "Conference Room A",
        startsAt: "2026-05-07T18:00",
        endsAt: "2026-05-07T19:30",
        description: "Quarterly planning session",
        status: "draft",
      },
      admin.id,
    );

    expect(created.status).toBe("draft");
    expect(store.auditLogs.at(-1)).toMatchObject({ action: "event.created" });

    const confirmed = await store.updateEventStatus(created.id, "confirmed", admin.id);
    expect(confirmed.status).toBe("confirmed");
    expect(confirmed.confirmedByName).toBe(admin.name);

    const remark = await store.addRemark({
      eventId: created.id,
      sectionId: section.id,
      body: "Budget approved for refreshments.",
      authorId: admin.id,
    });

    expect(remark.sectionName).toBe(section.name);
    expect(store.auditLogs.map((entry) => entry.action)).toContain("remark.created");
  });

  it("removes users by deactivating them and preserving audit history", async () => {
    const store = createMemoryStore();
    const admin = store.seedUsers.admin;
    const staff = store.seedUsers.staff;
    const session = await store.createSession(staff.id);

    const removed = await store.deactivateUser(staff.id, admin.id);

    expect(removed.isActive).toBe(false);
    expect(await store.getSessionUser(session.token)).toBeNull();
    expect((await store.listUsers()).find((user) => user.id === staff.id)).toMatchObject({ isActive: false });
    expect(store.auditLogs.at(-1)).toMatchObject({ action: "user.deactivated", entityId: staff.id });
  });

  it("edits users, sends reset invites, completes user-owned password resets, and restores access", async () => {
    const store = createMemoryStore();
    const admin = store.seedUsers.admin;
    const created = await store.createUser(
      {
        name: "Media Officer",
        email: "media@gra.gov.gh",
        role: "staff",
        password: "Temporary@2026",
      },
      admin.id,
    );
    const session = await store.createSession(created.id);

    const updated = await store.updateUser(
      {
        userId: created.id,
        name: "Senior Media Officer",
        email: "SENIOR.MEDIA@GRA.GOV.GH",
        role: "admin",
      },
      admin.id,
    );

    expect(updated).toMatchObject({
      name: "Senior Media Officer",
      email: "senior.media@gra.gov.gh",
      role: "admin",
      isActive: true,
    });

    const invite = await store.requestPasswordReset(created.id, admin.id);
    expect(invite.user.email).toBe("senior.media@gra.gov.gh");
    expect(invite.token).toHaveLength(43);

    const reset = await store.completePasswordReset({
      token: invite.token,
      password: "ResetPassword@2026",
    });

    expect(reset.id).toBe(created.id);
    expect(await store.getSessionUser(session.token)).toBeNull();
    expect((await store.findUserByEmail("senior.media@gra.gov.gh"))?.password).toBe("ResetPassword@2026");
    await expect(
      store.completePasswordReset({
        token: invite.token,
        password: "AnotherReset@2026",
      }),
    ).rejects.toThrow("Reset link is invalid or has expired.");

    await store.deactivateUser(created.id, admin.id);
    const restored = await store.restoreUser(created.id, admin.id);

    expect(restored.isActive).toBe(true);
    expect(store.auditLogs.map((entry) => entry.action)).toEqual(
      expect.arrayContaining([
        "user.updated",
        "user.password_reset_requested",
        "user.password_reset_completed",
        "user.deactivated",
        "user.restored",
      ]),
    );
  });

  it("removes sections by deactivating them while keeping existing records visible", async () => {
    const store = createMemoryStore();
    const admin = store.seedUsers.admin;
    const section = store.seedSections[0];

    const removed = await store.deactivateSection(section.id, admin.id);

    expect(removed.isActive).toBe(false);
    expect((await store.listSections()).find((item) => item.id === section.id)).toMatchObject({ isActive: false });
    expect((await store.listActiveSections()).map((item) => item.id)).not.toContain(section.id);
    expect(store.auditLogs.at(-1)).toMatchObject({ action: "section.deactivated", entityId: section.id });
  });

  it("updates and restores section settings", async () => {
    const store = createMemoryStore();
    const admin = store.seedUsers.admin;
    const section = store.seedSections[0];

    const updated = await store.updateSection(
      {
        sectionId: section.id,
        name: "Finance And Procurement",
        color: "#0b5cab",
        description: "Budget, procurement, and payment approvals.",
      },
      admin.id,
    );

    expect(updated).toMatchObject({
      name: "Finance And Procurement",
      color: "#0b5cab",
      description: "Budget, procurement, and payment approvals.",
      isActive: true,
    });

    await store.deactivateSection(section.id, admin.id);
    const restored = await store.restoreSection(section.id, admin.id);

    expect(restored.isActive).toBe(true);
    expect((await store.listActiveSections()).map((item) => item.id)).toContain(section.id);
    expect(store.auditLogs.map((entry) => entry.action)).toEqual(
      expect.arrayContaining(["section.updated", "section.deactivated", "section.restored"]),
    );
  });
});
