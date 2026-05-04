export const userRoles = ["admin", "staff"] as const;
export type UserRole = (typeof userRoles)[number];

export const eventStatuses = ["draft", "confirmed", "completed", "cancelled"] as const;
export type EventStatus = (typeof eventStatuses)[number];

export const attachmentKinds = ["document", "image"] as const;
export type AttachmentKind = (typeof attachmentKinds)[number];

export type SessionUser = {
  id?: string;
  name?: string;
  email?: string;
  role: UserRole;
  mustChangePassword?: boolean;
};

export type CalendarEventSummary = {
  id: string;
  title: string;
  type: string;
  venue: string;
  status: EventStatus;
  startsAt: string;
  endsAt: string;
  ownerName: string;
};

export type Section = {
  id: string;
  name: string;
  color: string;
  description?: string | null;
  isActive: boolean;
};

export type EventRemark = {
  id: string;
  eventId: string;
  sectionId: string;
  sectionName: string;
  sectionColor: string;
  body: string;
  authorId: string;
  authorName: string;
  createdAt: string;
};

export type EventAttachment = {
  id: string;
  eventId: string;
  name: string;
  kind: AttachmentKind;
  bytes: number;
  mimeType: string;
  cloudinaryPublicId: string;
  createdAt: string;
};

export type CalendarEventDetail = CalendarEventSummary & {
  description: string;
  ownerId: string;
  createdAt: string;
  confirmedAt?: string | null;
  confirmedByName?: string | null;
  remarks: EventRemark[];
  attachments: EventAttachment[];
};
