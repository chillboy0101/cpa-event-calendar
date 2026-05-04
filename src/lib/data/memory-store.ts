import crypto from "node:crypto";
import { assertAllowedTransition, localDateTimeToUtcIso, type CreateEventInput } from "@/lib/events";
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

type UserRecord = Required<Pick<SessionUser, "id" | "name" | "email" | "role">> & {
  isActive: boolean;
  password: string;
  mustChangePassword: boolean;
};

type PasswordResetTokenRecord = {
  id: string;
  tokenHash: string;
  userId: string;
  requestedById: string | null;
  expiresAt: string;
  usedAt: string | null;
  createdAt: string;
};

export type AuditLogEntry = {
  id: string;
  actorId: string | null;
  action: string;
  entityType: string;
  entityId: string;
  metadata: Record<string, unknown>;
  createdAt: string;
};

type AddRemarkInput = {
  eventId: string;
  sectionId: string;
  body: string;
  authorId: string;
};

type UpdateRemarkInput = AddRemarkInput & {
  remarkId: string;
};

type DeleteRemarkInput = {
  eventId: string;
  remarkId: string;
};

type AddAttachmentInput = {
  eventId: string;
  name: string;
  kind: AttachmentKind;
  bytes: number;
  mimeType: string;
  cloudinaryPublicId: string;
  createdById: string;
};

const nowIso = () => new Date().toISOString();
const passwordResetDurationMs = 1000 * 60 * 60;

function hashPasswordResetToken(token: string): string {
  return crypto.createHash("sha256").update(token).digest("hex");
}

const seedUsers = {
  admin: {
    id: "user-admin",
    name: "CPA Administrator",
    email: "admin@gra.gov.gh",
    role: "admin" as const,
    isActive: true,
    password: "Admin@2026!",
    mustChangePassword: false,
  },
  staff: {
    id: "user-staff",
    name: "CPA Staff",
    email: "staff@gra.gov.gh",
    role: "staff" as const,
    isActive: true,
    password: "Staff@2026!",
    mustChangePassword: false,
  },
};

const seedSections: Section[] = [
  {
    id: "section-finance",
    name: "Finance Section",
    color: "#d9a700",
    description: "Budget, payments, and refreshment approvals.",
    isActive: true,
  },
  {
    id: "section-operations",
    name: "Operations Section",
    color: "#1f9d62",
    description: "Venue, logistics, and room readiness.",
    isActive: true,
  },
  {
    id: "section-hr",
    name: "HR Section",
    color: "#0b5cab",
    description: "Attendance, protocol, and staff coordination.",
    isActive: true,
  },
  {
    id: "section-media",
    name: "Media Relations",
    color: "#7c3aed",
    description: "Press, coverage, photography, and statements.",
    isActive: true,
  },
];

const sampleEvents: CalendarEventDetail[] = [
  {
    id: "event-media-prep",
    title: "Media Prep",
    type: "Media",
    venue: "Media Room",
    status: "draft",
    startsAt: "2026-05-07T16:00:00.000Z",
    endsAt: "2026-05-07T17:00:00.000Z",
    ownerId: seedUsers.staff.id,
    ownerName: seedUsers.staff.name,
    description: "Prepare media notes and briefing materials for the CPA quarterly meeting.",
    createdAt: "2026-05-01T08:00:00.000Z",
    confirmedAt: null,
    confirmedByName: null,
    remarks: [],
    attachments: [],
  },
  {
    id: "event-quarterly-meeting",
    title: "CPA Quarterly Meeting",
    type: "Meeting",
    venue: "Conference Room A",
    status: "confirmed",
    startsAt: "2026-05-07T18:00:00.000Z",
    endsAt: "2026-05-07T19:30:00.000Z",
    ownerId: seedUsers.admin.id,
    ownerName: seedUsers.admin.name,
    description: "Quarterly CPA planning meeting for public education, media, and stakeholder events.",
    createdAt: "2026-05-01T09:00:00.000Z",
    confirmedAt: "2026-05-02T12:00:00.000Z",
    confirmedByName: seedUsers.admin.name,
    remarks: [
      {
        id: "remark-finance",
        eventId: "event-quarterly-meeting",
        sectionId: "section-finance",
        sectionName: "Finance Section",
        sectionColor: "#d9a700",
        body: "Budget approved for refreshments.",
        authorId: seedUsers.admin.id,
        authorName: seedUsers.admin.name,
        createdAt: "2026-05-02T12:05:00.000Z",
      },
      {
        id: "remark-operations",
        eventId: "event-quarterly-meeting",
        sectionId: "section-operations",
        sectionName: "Operations Section",
        sectionColor: "#1f9d62",
        body: "Conference Room A reserved.",
        authorId: seedUsers.staff.id,
        authorName: seedUsers.staff.name,
        createdAt: "2026-05-02T12:08:00.000Z",
      },
    ],
    attachments: [],
  },
  {
    id: "event-stakeholder-briefing",
    title: "Stakeholder Briefing",
    type: "Briefing",
    venue: "Boardroom",
    status: "confirmed",
    startsAt: "2026-05-07T20:00:00.000Z",
    endsAt: "2026-05-07T21:00:00.000Z",
    ownerId: seedUsers.admin.id,
    ownerName: seedUsers.admin.name,
    description: "Briefing with stakeholder engagement leads after the quarterly planning meeting.",
    createdAt: "2026-05-01T10:00:00.000Z",
    confirmedAt: "2026-05-02T13:00:00.000Z",
    confirmedByName: seedUsers.admin.name,
    remarks: [],
    attachments: [],
  },
  {
    id: "event-internal-audit",
    title: "Internal Audit",
    type: "Audit",
    venue: "CPA Office",
    status: "draft",
    startsAt: "2026-05-14T10:00:00.000Z",
    endsAt: "2026-05-14T12:00:00.000Z",
    ownerId: seedUsers.staff.id,
    ownerName: seedUsers.staff.name,
    description: "Internal audit readiness check for event records and communications material.",
    createdAt: "2026-05-04T09:00:00.000Z",
    confirmedAt: null,
    confirmedByName: null,
    remarks: [],
    attachments: [],
  },
  {
    id: "event-tax-compliance-training",
    title: "Tax Compliance Training",
    type: "Training",
    venue: "Training Centre",
    status: "confirmed",
    startsAt: "2026-05-21T09:00:00.000Z",
    endsAt: "2026-05-21T13:00:00.000Z",
    ownerId: seedUsers.admin.id,
    ownerName: seedUsers.admin.name,
    description: "Public education training session for tax compliance campaign messaging.",
    createdAt: "2026-05-05T09:00:00.000Z",
    confirmedAt: "2026-05-06T09:00:00.000Z",
    confirmedByName: seedUsers.admin.name,
    remarks: [],
    attachments: [],
  },
  {
    id: "event-cancelled-press-briefing",
    title: "Cancelled Press Briefing",
    type: "Briefing",
    venue: "Press Room",
    status: "cancelled",
    startsAt: "2026-05-28T14:00:00.000Z",
    endsAt: "2026-05-28T15:00:00.000Z",
    ownerId: seedUsers.staff.id,
    ownerName: seedUsers.staff.name,
    description: "Media briefing that was cancelled after the communication schedule changed.",
    createdAt: "2026-05-06T10:00:00.000Z",
    confirmedAt: null,
    confirmedByName: null,
    remarks: [],
    attachments: [],
  },
];

function summary(event: CalendarEventDetail): CalendarEventSummary {
  return {
    id: event.id,
    title: event.title,
    type: event.type,
    venue: event.venue,
    status: event.status,
    startsAt: event.startsAt,
    endsAt: event.endsAt,
    ownerName: event.ownerName,
  };
}

function publicUser(user: UserRecord) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    isActive: user.isActive,
    mustChangePassword: user.mustChangePassword,
  };
}

export function createMemoryStore() {
  const users = new Map<string, UserRecord>(Object.values(seedUsers).map((user) => [user.id, { ...user }]));
  const sections = new Map<string, Section>(seedSections.map((section) => [section.id, { ...section }]));
  const events = new Map<string, CalendarEventDetail>(
    sampleEvents.map((event) => [
      event.id,
      {
        ...event,
        remarks: event.remarks.map((remark) => ({ ...remark })),
        attachments: event.attachments.map((attachment) => ({ ...attachment })),
      },
    ]),
  );
  const sessions = new Map<string, { userId: string; expiresAt: string }>();
  const passwordResetTokens = new Map<string, PasswordResetTokenRecord>();
  const auditLogs: AuditLogEntry[] = [];

  const addAudit = (
    actorId: string | null,
    action: string,
    entityType: string,
    entityId: string,
    metadata: Record<string, unknown> = {},
  ) => {
    auditLogs.push({
      id: crypto.randomUUID(),
      actorId,
      action,
      entityType,
      entityId,
      metadata,
      createdAt: nowIso(),
    });
  };

  const store = {
    seedUsers,
    seedSections,
    auditLogs,

    async listUsers() {
      return [...users.values()].map(publicUser);
    },

    async findUserByEmail(email: string) {
      const normalized = email.trim().toLowerCase();
      return [...users.values()].find((user) => user.email.toLowerCase() === normalized) ?? null;
    },

    async getUserById(id: string) {
      return users.get(id) ?? null;
    },

    async createUser(input: { name: string; email: string; role: UserRole; password: string }, actorId: string) {
      const normalizedEmail = input.email.trim().toLowerCase();
      const existing = [...users.values()].find((user) => user.email.toLowerCase() === normalizedEmail);
      if (existing) throw new Error("A user with this email already exists.");

      const user: UserRecord = {
        id: crypto.randomUUID(),
        name: input.name,
        email: normalizedEmail,
        role: input.role,
        isActive: true,
        password: input.password,
        mustChangePassword: true,
      };
      users.set(user.id, user);
      addAudit(actorId, "user.created", "user", user.id, { email: user.email, role: user.role });
      return user;
    },

    async updateUser(input: { userId: string; name: string; email: string; role: UserRole }, actorId: string) {
      const user = users.get(input.userId);
      if (!user) throw new Error("User was not found.");

      const normalizedEmail = input.email.trim().toLowerCase();
      const emailOwner = [...users.values()].find(
        (item) => item.id !== input.userId && item.email.toLowerCase() === normalizedEmail,
      );
      if (emailOwner) throw new Error("A different user already uses this email.");

      user.name = input.name;
      user.email = normalizedEmail;
      user.role = input.role;
      addAudit(actorId, "user.updated", "user", user.id, { email: user.email, role: user.role });
      return publicUser(user);
    },

    async resetUserPassword(input: { userId: string; password: string }, actorId: string) {
      const user = users.get(input.userId);
      if (!user) throw new Error("User was not found.");

      user.password = input.password;
      user.mustChangePassword = false;
      for (const [token, session] of sessions.entries()) {
        if (session.userId === input.userId) sessions.delete(token);
      }
      addAudit(actorId, "user.password_reset", "user", user.id, { email: user.email });
      return publicUser(user);
    },

    async requestPasswordReset(userId: string, actorId: string) {
      const user = users.get(userId);
      if (!user) throw new Error("User was not found.");

      const token = crypto.randomBytes(32).toString("base64url");
      const tokenHash = hashPasswordResetToken(token);
      const expiresAt = new Date(Date.now() + passwordResetDurationMs).toISOString();
      passwordResetTokens.set(tokenHash, {
        id: crypto.randomUUID(),
        tokenHash,
        userId: user.id,
        requestedById: actorId,
        expiresAt,
        usedAt: null,
        createdAt: nowIso(),
      });
      addAudit(actorId, "user.password_reset_requested", "user", user.id, { email: user.email, expiresAt });
      return { user: publicUser(user), token, expiresAt };
    },

    async completePasswordReset(input: { token: string; password: string }) {
      const tokenHash = hashPasswordResetToken(input.token);
      const resetToken = passwordResetTokens.get(tokenHash);
      if (!resetToken || resetToken.usedAt || new Date(resetToken.expiresAt).getTime() < Date.now()) {
        throw new Error("Reset link is invalid or has expired.");
      }

      const user = users.get(resetToken.userId);
      if (!user || !user.isActive) throw new Error("Reset link is invalid or has expired.");

      user.password = input.password;
      user.mustChangePassword = false;
      resetToken.usedAt = nowIso();
      for (const [sessionToken, session] of sessions.entries()) {
        if (session.userId === user.id) sessions.delete(sessionToken);
      }
      addAudit(null, "user.password_reset_completed", "user", user.id, { email: user.email });
      return publicUser(user);
    },

    async deactivateUser(userId: string, actorId: string) {
      const user = users.get(userId);
      if (!user) throw new Error("User was not found.");

      user.isActive = false;
      for (const [token, session] of sessions.entries()) {
        if (session.userId === userId) sessions.delete(token);
      }
      addAudit(actorId, "user.deactivated", "user", user.id, { email: user.email, role: user.role });
      return publicUser(user);
    },

    async restoreUser(userId: string, actorId: string) {
      const user = users.get(userId);
      if (!user) throw new Error("User was not found.");

      user.isActive = true;
      addAudit(actorId, "user.restored", "user", user.id, { email: user.email, role: user.role });
      return publicUser(user);
    },

    async createSession(userId: string) {
      const token = crypto.randomUUID();
      const expiresAt = new Date(Date.now() + 1000 * 60 * 60 * 8).toISOString();
      sessions.set(token, { userId, expiresAt });
      return { token, expiresAt };
    },

    async getSessionUser(token: string | undefined) {
      if (!token) return null;
      const session = sessions.get(token);
      if (!session || new Date(session.expiresAt).getTime() < Date.now()) return null;
      const user = users.get(session.userId);
      if (!user || !user.isActive) return null;
      return {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        mustChangePassword: user.mustChangePassword,
      };
    },

    async deleteSession(token: string | undefined) {
      if (token) sessions.delete(token);
    },

    async listSections() {
      return [...sections.values()].sort((a, b) => a.name.localeCompare(b.name));
    },

    async listActiveSections() {
      return [...sections.values()].filter((section) => section.isActive).sort((a, b) => a.name.localeCompare(b.name));
    },

    async createSection(input: { name: string; color: string; description?: string }, actorId: string) {
      const existing = [...sections.values()].find((section) => section.name.toLowerCase() === input.name.trim().toLowerCase());
      if (existing) throw new Error("A section with this name already exists.");

      const section: Section = {
        id: crypto.randomUUID(),
        name: input.name.trim(),
        color: input.color,
        description: input.description ?? null,
        isActive: true,
      };
      sections.set(section.id, section);
      addAudit(actorId, "section.created", "section", section.id, { name: section.name });
      return section;
    },

    async updateSection(
      input: { sectionId: string; name: string; color: string; description?: string },
      actorId: string,
    ) {
      const section = sections.get(input.sectionId);
      if (!section) throw new Error("Section was not found.");

      const normalizedName = input.name.trim();
      const nameOwner = [...sections.values()].find(
        (item) => item.id !== input.sectionId && item.name.toLowerCase() === normalizedName.toLowerCase(),
      );
      if (nameOwner) throw new Error("A different section already uses this name.");

      section.name = normalizedName;
      section.color = input.color;
      section.description = input.description?.trim() || null;
      addAudit(actorId, "section.updated", "section", section.id, { name: section.name });
      return section;
    },

    async deactivateSection(sectionId: string, actorId: string) {
      const section = sections.get(sectionId);
      if (!section) throw new Error("Section was not found.");

      section.isActive = false;
      addAudit(actorId, "section.deactivated", "section", section.id, { name: section.name });
      return section;
    },

    async restoreSection(sectionId: string, actorId: string) {
      const section = sections.get(sectionId);
      if (!section) throw new Error("Section was not found.");

      section.isActive = true;
      addAudit(actorId, "section.restored", "section", section.id, { name: section.name });
      return section;
    },

    async listEventSummaries() {
      return [...events.values()].map(summary).sort((a, b) => a.startsAt.localeCompare(b.startsAt));
    },

    async listEventDetails() {
      return [...events.values()].sort((a, b) => a.startsAt.localeCompare(b.startsAt));
    },

    async getEventDetail(eventId: string) {
      return events.get(eventId) ?? null;
    },

    async createEvent(input: CreateEventInput, ownerId: string) {
      const owner = users.get(ownerId);
      if (!owner) throw new Error("Event owner was not found.");

      const event: CalendarEventDetail = {
        id: crypto.randomUUID(),
        title: input.title,
        type: input.type,
        venue: input.venue,
        status: input.status,
        startsAt: localDateTimeToUtcIso(input.startsAt),
        endsAt: localDateTimeToUtcIso(input.endsAt),
        description: input.description,
        ownerId,
        ownerName: owner.name,
        createdAt: nowIso(),
        confirmedAt: null,
        confirmedByName: null,
        remarks: [],
        attachments: [],
      };
      events.set(event.id, event);
      addAudit(ownerId, "event.created", "event", event.id, { title: event.title, status: event.status });
      return event;
    },

    async updateEventStatus(eventId: string, status: EventStatus, actorId: string) {
      const event = events.get(eventId);
      const actor = users.get(actorId);
      if (!event) throw new Error("Event was not found.");
      if (!actor) throw new Error("Actor was not found.");

      assertAllowedTransition(event.status, status);
      event.status = status;
      if (status === "confirmed") {
        event.confirmedAt = nowIso();
        event.confirmedByName = actor.name;
      }
      addAudit(actorId, "event.status_changed", "event", eventId, { status });
      return event;
    },

    async deleteEvent(eventId: string, actorId: string) {
      const event = events.get(eventId);
      if (!event) throw new Error("Event was not found.");

      events.delete(eventId);
      addAudit(actorId, "event.deleted", "event", eventId, { title: event.title, status: event.status });
      return event;
    },

    async addRemark(input: AddRemarkInput) {
      const event = events.get(input.eventId);
      const section = sections.get(input.sectionId);
      const author = users.get(input.authorId);
      if (!event) throw new Error("Event was not found.");
      if (!section) throw new Error("Section was not found.");
      if (!author) throw new Error("Author was not found.");

      const remark: EventRemark = {
        id: crypto.randomUUID(),
        eventId: event.id,
        sectionId: section.id,
        sectionName: section.name,
        sectionColor: section.color,
        body: input.body,
        authorId: author.id,
        authorName: author.name,
        createdAt: nowIso(),
      };
      event.remarks.unshift(remark);
      addAudit(input.authorId, "remark.created", "event", event.id, { section: section.name });
      return remark;
    },

    async updateRemark(input: UpdateRemarkInput) {
      const event = events.get(input.eventId);
      const section = sections.get(input.sectionId);
      const author = users.get(input.authorId);
      if (!event) throw new Error("Event was not found.");
      if (!section) throw new Error("Section was not found.");
      if (!author) throw new Error("Author was not found.");

      const remark = event.remarks.find((item) => item.id === input.remarkId);
      if (!remark) throw new Error("Section record was not found.");

      remark.sectionId = section.id;
      remark.sectionName = section.name;
      remark.sectionColor = section.color;
      remark.body = input.body;
      addAudit(input.authorId, "remark.updated", "event", event.id, { remarkId: remark.id, section: section.name });
      return remark;
    },

    async deleteRemark(input: DeleteRemarkInput, actorId: string) {
      const event = events.get(input.eventId);
      if (!event) throw new Error("Event was not found.");

      const index = event.remarks.findIndex((item) => item.id === input.remarkId);
      if (index === -1) throw new Error("Section record was not found.");

      const [remark] = event.remarks.splice(index, 1);
      addAudit(actorId, "remark.deleted", "event", event.id, { remarkId: remark.id, section: remark.sectionName });
    },

    async addAttachment(input: AddAttachmentInput) {
      const event = events.get(input.eventId);
      if (!event) throw new Error("Event was not found.");

      const attachment: EventAttachment = {
        id: crypto.randomUUID(),
        eventId: event.id,
        name: input.name,
        kind: input.kind,
        bytes: input.bytes,
        mimeType: input.mimeType,
        cloudinaryPublicId: input.cloudinaryPublicId,
        createdAt: nowIso(),
      };
      event.attachments.unshift(attachment);
      addAudit(input.createdById, "attachment.created", "event", event.id, {
        name: attachment.name,
        kind: attachment.kind,
      });
      return attachment;
    },
  };

  return store;
}

let singleton: ReturnType<typeof createMemoryStore> | null = null;

export function getMemoryStore() {
  singleton ??= createMemoryStore();
  return singleton;
}
