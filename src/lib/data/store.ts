import crypto from "node:crypto";
import { and, asc, eq, gt, isNull } from "drizzle-orm";
import { createEventInputSchema, localDateTimeToUtcIso } from "@/lib/events";
import { hashPassword } from "@/lib/auth/password";
import { getMemoryStore } from "@/lib/data/memory-store";
import { getDb, hasDatabaseUrl } from "@/lib/db";
import {
  auditLogs,
  eventAttachments,
  eventRemarks,
  events,
  passwordResetTokens,
  sections,
  sessions,
  users,
} from "@/lib/db/schema";
import type {
  AttachmentKind,
  CalendarEventDetail,
  CalendarEventSummary,
  EventAttachment,
  EventRemark,
  EventStatus,
  Section,
  SessionUser,
  UserRole,
} from "@/lib/types";

const passwordResetDurationMs = 1000 * 60 * 60;

function hashPasswordResetToken(token: string): string {
  return crypto.createHash("sha256").update(token).digest("hex");
}

export async function listSections(): Promise<Section[]> {
  if (!hasDatabaseUrl()) return getMemoryStore().listSections();

  return getDb()
    .select({
      id: sections.id,
      name: sections.name,
      color: sections.color,
      description: sections.description,
      isActive: sections.isActive,
    })
    .from(sections)
    .orderBy(asc(sections.name));
}

export async function listActiveSections(): Promise<Section[]> {
  if (!hasDatabaseUrl()) return getMemoryStore().listActiveSections();

  return getDb()
    .select({
      id: sections.id,
      name: sections.name,
      color: sections.color,
      description: sections.description,
      isActive: sections.isActive,
    })
    .from(sections)
    .where(eq(sections.isActive, true))
    .orderBy(asc(sections.name));
}

export async function listUsers() {
  if (!hasDatabaseUrl()) return getMemoryStore().listUsers();

  return getDb()
    .select({
      id: users.id,
      name: users.name,
      email: users.email,
      role: users.role,
      isActive: users.isActive,
      mustChangePassword: users.mustChangePassword,
    })
    .from(users)
    .orderBy(asc(users.name));
}

export async function getUserByEmailRecord(email: string): Promise<(SessionUser & { isActive: boolean }) | null> {
  const normalizedEmail = email.trim().toLowerCase();

  if (!hasDatabaseUrl()) {
    const user = await getMemoryStore().findUserByEmail(normalizedEmail);
    if (!user) return null;
    return {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      isActive: user.isActive,
      mustChangePassword: user.mustChangePassword,
    };
  }

  const [user] = await getDb()
    .select({
      id: users.id,
      name: users.name,
      email: users.email,
      role: users.role,
      isActive: users.isActive,
      mustChangePassword: users.mustChangePassword,
    })
    .from(users)
    .where(eq(users.email, normalizedEmail))
    .limit(1);

  return user ?? null;
}

export async function createUserRecord(input: { name: string; email: string; role: UserRole; password: string }, actorId: string) {
  if (!hasDatabaseUrl()) return getMemoryStore().createUser(input, actorId);

  const normalizedEmail = input.email.trim().toLowerCase();
  const [existing] = await getDb().select({ id: users.id }).from(users).where(eq(users.email, normalizedEmail)).limit(1);
  if (existing) throw new Error("A user with this email already exists.");

  const [user] = await getDb()
    .insert(users)
    .values({
      name: input.name,
      email: normalizedEmail,
      role: input.role,
      passwordHash: await hashPassword(input.password),
      mustChangePassword: true,
    })
    .returning();

  await addAudit(actorId, "user.created", "user", user.id, { email: user.email, role: user.role });
  return user;
}

export async function updateUserRecord(
  input: { userId: string; name: string; email: string; role: UserRole },
  actorId: string,
) {
  if (!hasDatabaseUrl()) return getMemoryStore().updateUser(input, actorId);

  const normalizedEmail = input.email.trim().toLowerCase();
  const [emailOwner] = await getDb().select({ id: users.id }).from(users).where(eq(users.email, normalizedEmail)).limit(1);
  if (emailOwner && emailOwner.id !== input.userId) {
    throw new Error("A different user already uses this email.");
  }

  const [user] = await getDb()
    .update(users)
    .set({
      name: input.name,
      email: normalizedEmail,
      role: input.role,
      updatedAt: new Date(),
    })
    .where(eq(users.id, input.userId))
    .returning({
      id: users.id,
      name: users.name,
      email: users.email,
      role: users.role,
      isActive: users.isActive,
    });

  if (!user) throw new Error("User was not found.");

  await addAudit(actorId, "user.updated", "user", user.id, { email: user.email, role: user.role });
  return user;
}

export async function resetUserPasswordRecord(input: { userId: string; password: string }, actorId: string) {
  if (!hasDatabaseUrl()) return getMemoryStore().resetUserPassword(input, actorId);

  const [user] = await getDb()
    .update(users)
    .set({
      passwordHash: await hashPassword(input.password),
      mustChangePassword: false,
      updatedAt: new Date(),
    })
    .where(eq(users.id, input.userId))
    .returning({
      id: users.id,
      name: users.name,
      email: users.email,
      role: users.role,
      isActive: users.isActive,
      mustChangePassword: users.mustChangePassword,
    });

  if (!user) throw new Error("User was not found.");

  await getDb().delete(sessions).where(eq(sessions.userId, input.userId));
  await addAudit(actorId, "user.password_reset", "user", user.id, { email: user.email });
  return user;
}

export async function requestPasswordResetRecord(userId: string, actorId: string) {
  if (!hasDatabaseUrl()) return getMemoryStore().requestPasswordReset(userId, actorId);

  const [user] = await getDb()
    .select({
      id: users.id,
      name: users.name,
      email: users.email,
      role: users.role,
      isActive: users.isActive,
      mustChangePassword: users.mustChangePassword,
    })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);

  if (!user) throw new Error("User was not found.");

  const token = crypto.randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + passwordResetDurationMs);
  await getDb().insert(passwordResetTokens).values({
    userId: user.id,
    requestedById: actorId,
    tokenHash: hashPasswordResetToken(token),
    expiresAt,
  });

  await addAudit(actorId, "user.password_reset_requested", "user", user.id, {
    email: user.email,
    expiresAt: expiresAt.toISOString(),
  });
  return { user, token, expiresAt: expiresAt.toISOString() };
}

export async function completePasswordResetRecord(input: { token: string; password: string }) {
  if (!hasDatabaseUrl()) return getMemoryStore().completePasswordReset(input);

  const [resetToken] = await getDb()
    .select()
    .from(passwordResetTokens)
    .where(
      and(
        eq(passwordResetTokens.tokenHash, hashPasswordResetToken(input.token)),
        isNull(passwordResetTokens.usedAt),
        gt(passwordResetTokens.expiresAt, new Date()),
      ),
    )
    .limit(1);

  if (!resetToken) throw new Error("Reset link is invalid or has expired.");

  const [user] = await getDb()
    .update(users)
    .set({
      passwordHash: await hashPassword(input.password),
      mustChangePassword: false,
      updatedAt: new Date(),
    })
    .where(and(eq(users.id, resetToken.userId), eq(users.isActive, true)))
    .returning({
      id: users.id,
      name: users.name,
      email: users.email,
      role: users.role,
      isActive: users.isActive,
      mustChangePassword: users.mustChangePassword,
    });

  if (!user) throw new Error("Reset link is invalid or has expired.");

  await getDb().update(passwordResetTokens).set({ usedAt: new Date() }).where(eq(passwordResetTokens.id, resetToken.id));
  await getDb().delete(sessions).where(eq(sessions.userId, user.id));
  await addAudit(null, "user.password_reset_completed", "user", user.id, { email: user.email });
  return user;
}

export async function deactivateUserRecord(userId: string, actorId: string) {
  if (!hasDatabaseUrl()) return getMemoryStore().deactivateUser(userId, actorId);

  const [user] = await getDb()
    .update(users)
    .set({ isActive: false, updatedAt: new Date() })
    .where(eq(users.id, userId))
    .returning({
      id: users.id,
      name: users.name,
      email: users.email,
      role: users.role,
      isActive: users.isActive,
    });

  if (!user) throw new Error("User was not found.");

  await getDb().delete(sessions).where(eq(sessions.userId, userId));
  await addAudit(actorId, "user.deactivated", "user", user.id, { email: user.email, role: user.role });
  return user;
}

export async function restoreUserRecord(userId: string, actorId: string) {
  if (!hasDatabaseUrl()) return getMemoryStore().restoreUser(userId, actorId);

  const [user] = await getDb()
    .update(users)
    .set({ isActive: true, updatedAt: new Date() })
    .where(eq(users.id, userId))
    .returning({
      id: users.id,
      name: users.name,
      email: users.email,
      role: users.role,
      isActive: users.isActive,
    });

  if (!user) throw new Error("User was not found.");

  await addAudit(actorId, "user.restored", "user", user.id, { email: user.email, role: user.role });
  return user;
}

export async function createSectionRecord(input: { name: string; color: string; description?: string }, actorId: string) {
  if (!hasDatabaseUrl()) return getMemoryStore().createSection(input, actorId);

  const [section] = await getDb()
    .insert(sections)
    .values({
      name: input.name,
      color: input.color,
      description: input.description,
    })
    .returning();

  await addAudit(actorId, "section.created", "section", section.id, { name: section.name });
  return section;
}

export async function updateSectionRecord(
  input: { sectionId: string; name: string; color: string; description?: string },
  actorId: string,
) {
  if (!hasDatabaseUrl()) return getMemoryStore().updateSection(input, actorId);

  const normalizedName = input.name.trim();
  const [nameOwner] = await getDb().select({ id: sections.id }).from(sections).where(eq(sections.name, normalizedName)).limit(1);
  if (nameOwner && nameOwner.id !== input.sectionId) {
    throw new Error("A different section already uses this name.");
  }

  const [section] = await getDb()
    .update(sections)
    .set({
      name: normalizedName,
      color: input.color,
      description: input.description?.trim() || null,
      updatedAt: new Date(),
    })
    .where(eq(sections.id, input.sectionId))
    .returning({
      id: sections.id,
      name: sections.name,
      color: sections.color,
      description: sections.description,
      isActive: sections.isActive,
    });

  if (!section) throw new Error("Section was not found.");

  await addAudit(actorId, "section.updated", "section", section.id, { name: section.name });
  return section;
}

export async function deactivateSectionRecord(sectionId: string, actorId: string) {
  if (!hasDatabaseUrl()) return getMemoryStore().deactivateSection(sectionId, actorId);

  const [section] = await getDb()
    .update(sections)
    .set({ isActive: false, updatedAt: new Date() })
    .where(eq(sections.id, sectionId))
    .returning({
      id: sections.id,
      name: sections.name,
      color: sections.color,
      description: sections.description,
      isActive: sections.isActive,
    });

  if (!section) throw new Error("Section was not found.");

  await addAudit(actorId, "section.deactivated", "section", section.id, { name: section.name });
  return section;
}

export async function restoreSectionRecord(sectionId: string, actorId: string) {
  if (!hasDatabaseUrl()) return getMemoryStore().restoreSection(sectionId, actorId);

  const [section] = await getDb()
    .update(sections)
    .set({ isActive: true, updatedAt: new Date() })
    .where(eq(sections.id, sectionId))
    .returning({
      id: sections.id,
      name: sections.name,
      color: sections.color,
      description: sections.description,
      isActive: sections.isActive,
    });

  if (!section) throw new Error("Section was not found.");

  await addAudit(actorId, "section.restored", "section", section.id, { name: section.name });
  return section;
}

export async function listEventSummaries(): Promise<CalendarEventSummary[]> {
  if (!hasDatabaseUrl()) return getMemoryStore().listEventSummaries();

  const rows = await getDb().query.events.findMany({
    orderBy: [asc(events.startsAt)],
    with: {
      owner: true,
    },
  });

  return rows.map((event) => ({
    id: event.id,
    title: event.title,
    type: event.type,
    venue: event.venue,
    status: event.status,
    startsAt: event.startsAt.toISOString(),
    endsAt: event.endsAt.toISOString(),
    ownerName: event.owner.name,
  }));
}

export async function listEventDetails(): Promise<CalendarEventDetail[]> {
  if (!hasDatabaseUrl()) return getMemoryStore().listEventDetails();

  const rows = await getDb().query.events.findMany({
    orderBy: [asc(events.startsAt)],
    with: {
      owner: true,
      confirmedBy: true,
      remarks: {
        with: {
          section: true,
          author: true,
        },
      },
      attachments: true,
    },
  });

  return rows.map(mapDbEventDetail);
}

export async function getEventDetail(eventId: string): Promise<CalendarEventDetail | null> {
  if (!hasDatabaseUrl()) return getMemoryStore().getEventDetail(eventId);

  const row = await getDb().query.events.findFirst({
    where: eq(events.id, eventId),
    with: {
      owner: true,
      confirmedBy: true,
      remarks: {
        with: {
          section: true,
          author: true,
        },
      },
      attachments: true,
    },
  });

  return row ? mapDbEventDetail(row) : null;
}

export async function createEventRecord(formInput: unknown, ownerId: string): Promise<CalendarEventDetail> {
  const input = createEventInputSchema.parse(formInput);
  if (!hasDatabaseUrl()) return getMemoryStore().createEvent(input, ownerId);

  const [event] = await getDb()
    .insert(events)
    .values({
      title: input.title,
      type: input.type,
      venue: input.venue,
      startsAt: new Date(localDateTimeToUtcIso(input.startsAt)),
      endsAt: new Date(localDateTimeToUtcIso(input.endsAt)),
      description: input.description,
      status: input.status,
      ownerId,
    })
    .returning();

  await addAudit(ownerId, "event.created", "event", event.id, { title: event.title, status: event.status });
  const detail = await getEventDetail(event.id);
  if (!detail) throw new Error("Created event could not be loaded.");
  return detail;
}

export async function updateEventStatusRecord(eventId: string, status: EventStatus, actorId: string) {
  if (!hasDatabaseUrl()) return getMemoryStore().updateEventStatus(eventId, status, actorId);

  const current = await getEventDetail(eventId);
  if (!current) throw new Error("Event was not found.");

  const { assertAllowedTransition } = await import("@/lib/events");
  assertAllowedTransition(current.status, status);

  const [updated] = await getDb()
    .update(events)
    .set({
      status,
      confirmedById: status === "confirmed" ? actorId : undefined,
      confirmedAt: status === "confirmed" ? new Date() : undefined,
      updatedAt: new Date(),
    })
    .where(eq(events.id, eventId))
    .returning();

  await addAudit(actorId, "event.status_changed", "event", eventId, { status });
  const detail = await getEventDetail(updated.id);
  if (!detail) throw new Error("Updated event could not be loaded.");
  return detail;
}

export async function deleteEventRecord(eventId: string, actorId: string): Promise<CalendarEventDetail> {
  if (!hasDatabaseUrl()) return getMemoryStore().deleteEvent(eventId, actorId);

  const current = await getEventDetail(eventId);
  if (!current) throw new Error("Event was not found.");

  await getDb().delete(events).where(eq(events.id, eventId));
  await addAudit(actorId, "event.deleted", "event", eventId, { title: current.title, status: current.status });
  return current;
}

export async function addRemarkRecord(input: { eventId: string; sectionId: string; body: string }, actorId: string): Promise<EventRemark> {
  if (!hasDatabaseUrl()) {
    return getMemoryStore().addRemark({ ...input, authorId: actorId });
  }

  const [remark] = await getDb()
    .insert(eventRemarks)
    .values({
      eventId: input.eventId,
      sectionId: input.sectionId,
      body: input.body,
      authorId: actorId,
    })
    .returning();

  await addAudit(actorId, "remark.created", "event", input.eventId, { sectionId: input.sectionId });
  const event = await getEventDetail(input.eventId);
  const mapped = event?.remarks.find((item) => item.id === remark.id);
  if (!mapped) throw new Error("Created remark could not be loaded.");
  return mapped;
}

export async function updateRemarkRecord(
  input: { eventId: string; remarkId: string; sectionId: string; body: string },
  actorId: string,
): Promise<EventRemark> {
  if (!hasDatabaseUrl()) {
    return getMemoryStore().updateRemark({ ...input, authorId: actorId });
  }

  const [remark] = await getDb()
    .update(eventRemarks)
    .set({
      sectionId: input.sectionId,
      body: input.body,
    })
    .where(and(eq(eventRemarks.id, input.remarkId), eq(eventRemarks.eventId, input.eventId)))
    .returning();

  if (!remark) throw new Error("Section record was not found.");

  await addAudit(actorId, "remark.updated", "event", input.eventId, {
    remarkId: input.remarkId,
    sectionId: input.sectionId,
  });
  const event = await getEventDetail(input.eventId);
  const mapped = event?.remarks.find((item) => item.id === remark.id);
  if (!mapped) throw new Error("Updated record could not be loaded.");
  return mapped;
}

export async function deleteRemarkRecord(input: { eventId: string; remarkId: string }, actorId: string): Promise<void> {
  if (!hasDatabaseUrl()) {
    await getMemoryStore().deleteRemark(input, actorId);
    return;
  }

  const [remark] = await getDb()
    .delete(eventRemarks)
    .where(and(eq(eventRemarks.id, input.remarkId), eq(eventRemarks.eventId, input.eventId)))
    .returning();

  if (!remark) throw new Error("Section record was not found.");

  await addAudit(actorId, "remark.deleted", "event", input.eventId, {
    remarkId: input.remarkId,
    sectionId: remark.sectionId,
  });
}

export async function addAttachmentRecord(input: {
  eventId: string;
  name: string;
  kind: AttachmentKind;
  bytes: number;
  mimeType: string;
  cloudinaryPublicId: string;
  createdById: string;
}): Promise<EventAttachment> {
  if (!hasDatabaseUrl()) return getMemoryStore().addAttachment(input);

  const [attachment] = await getDb().insert(eventAttachments).values(input).returning();
  await addAudit(input.createdById, "attachment.created", "event", input.eventId, {
    name: input.name,
    kind: input.kind,
  });

  return {
    id: attachment.id,
    eventId: attachment.eventId,
    name: attachment.name,
    kind: attachment.kind,
    bytes: attachment.bytes,
    mimeType: attachment.mimeType,
    cloudinaryPublicId: attachment.cloudinaryPublicId,
    createdAt: attachment.createdAt.toISOString(),
  };
}

async function addAudit(
  actorId: string | null,
  action: string,
  entityType: string,
  entityId: string,
  metadata: Record<string, unknown>,
) {
  await getDb().insert(auditLogs).values({ actorId, action, entityType, entityId, metadata });
}

type DbEventDetail = typeof events.$inferSelect & {
  owner: typeof users.$inferSelect;
  confirmedBy: typeof users.$inferSelect | null;
  remarks: Array<
    typeof eventRemarks.$inferSelect & {
      section: typeof sections.$inferSelect;
      author: typeof users.$inferSelect;
    }
  >;
  attachments: Array<typeof eventAttachments.$inferSelect>;
};

function mapDbEventDetail(event: DbEventDetail): CalendarEventDetail {
  return {
    id: event.id,
    title: event.title,
    type: event.type,
    venue: event.venue,
    status: event.status,
    startsAt: event.startsAt.toISOString(),
    endsAt: event.endsAt.toISOString(),
    ownerId: event.ownerId,
    ownerName: event.owner.name,
    description: event.description,
    createdAt: event.createdAt.toISOString(),
    confirmedAt: event.confirmedAt?.toISOString() ?? null,
    confirmedByName: event.confirmedBy?.name ?? null,
    remarks: event.remarks.map((remark) => ({
      id: remark.id,
      eventId: remark.eventId,
      sectionId: remark.sectionId,
      sectionName: remark.section.name,
      sectionColor: remark.section.color,
      body: remark.body,
      authorId: remark.authorId,
      authorName: remark.author.name,
      createdAt: remark.createdAt.toISOString(),
    })),
    attachments: event.attachments.map((attachment) => ({
      id: attachment.id,
      eventId: attachment.eventId,
      name: attachment.name,
      kind: attachment.kind,
      bytes: attachment.bytes,
      mimeType: attachment.mimeType,
      cloudinaryPublicId: attachment.cloudinaryPublicId,
      createdAt: attachment.createdAt.toISOString(),
    })),
  };
}
