"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { generateTemporaryPassword } from "@/lib/auth/temp-password";
import { createNeonAuthUser, isNeonAuthConfigured, requestNeonAuthPasswordReset } from "@/lib/auth/neon-auth";
import { requireCurrentUser } from "@/lib/auth/session";
import { uploadPrivateAttachment } from "@/lib/storage/evidence";
import {
  addAttachmentRecord,
  addRemarkRecord,
  createEventRecord,
  createSectionRecord,
  createUserRecord,
  deactivateSectionRecord,
  deactivateUserRecord,
  deleteRemarkRecord,
  deleteEventRecord,
  getEventDetail,
  requestPasswordResetRecord,
  restoreSectionRecord,
  restoreUserRecord,
  updateRemarkRecord,
  updateSectionRecord,
  updateUserRecord,
  updateEventStatusRecord,
} from "@/lib/data/store";
import { sendPasswordResetEmail } from "@/lib/email/password-reset";
import { sendUserWelcomeEmail } from "@/lib/email/user-welcome";
import { canDeleteEvent } from "@/lib/event-permissions";
import { eventStatusOptions } from "@/lib/events";
import { requireRole } from "@/lib/rbac";
import { userRoles, type EventRemark, type EventStatus, type SessionUser } from "@/lib/types";
import { validateAttachmentPolicy } from "@/lib/uploads";

const remarkSchema = z.object({
  eventId: z.string().min(1),
  sectionId: z.string().min(1),
  body: z.string().trim().min(2, "Remark is required").max(1200),
});

const updateRemarkSchema = remarkSchema.extend({
  remarkId: z.string().min(1),
});

const deleteRemarkSchema = z.object({
  eventId: z.string().min(1),
  remarkId: z.string().min(1),
});

const sectionSchema = z.object({
  name: z.string().trim().min(2).max(120),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  description: z.string().trim().max(500).optional(),
});

const updateSectionSchema = sectionSchema.extend({
  sectionId: z.string().min(1),
});

const userSchema = z.object({
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(180),
  role: z.enum(userRoles),
});

const updateUserSchema = z.object({
  userId: z.string().min(1),
  name: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(180),
  role: z.enum(userRoles),
});

const idSchema = z.string().min(1);

function stringValue(formData: FormData, key: string): string {
  return String(formData.get(key) ?? "");
}

function canManageSectionRecord(user: SessionUser, remark: Pick<EventRemark, "authorId">): boolean {
  return user.role === "admin" || remark.authorId === user.id;
}

export async function createEventAction(formData: FormData): Promise<void> {
  const user = await requireCurrentUser();
  requireRole(user, "create:event");

  const event = await createEventRecord(
    {
      title: stringValue(formData, "title"),
      type: stringValue(formData, "type"),
      venue: stringValue(formData, "venue"),
      startsAt: stringValue(formData, "startsAt"),
      endsAt: stringValue(formData, "endsAt"),
      description: stringValue(formData, "description"),
      status: "draft",
    },
    user.id!,
  );

  revalidatePath("/calendar");
  redirect(`/events/${event.id}`);
}

export async function updateEventStatusAction(formData: FormData): Promise<void> {
  const user = await requireCurrentUser();
  const status = stringValue(formData, "status") as EventStatus;
  const eventId = stringValue(formData, "eventId");

  if (!eventStatusOptions.includes(status)) {
    throw new Error("Invalid event status.");
  }

  if (status === "confirmed") requireRole(user, "confirm:event");
  if (status === "completed") requireRole(user, "complete:event");
  if (status === "cancelled") requireRole(user, "cancel:event");

  await updateEventStatusRecord(eventId, status, user.id!);
  revalidatePath("/calendar");
  revalidatePath(`/events/${eventId}`);
}

export async function deleteEventAction(formData: FormData): Promise<void> {
  const user = await requireCurrentUser();
  const eventId = idSchema.parse(stringValue(formData, "eventId"));
  const event = await getEventDetail(eventId);

  if (!event) {
    throw new Error("Event was not found.");
  }

  if (!canDeleteEvent(user, event)) {
    throw new Error("You do not have permission to delete this event.");
  }

  await deleteEventRecord(eventId, user.id!);
  revalidatePath("/calendar");
  revalidatePath(`/events/${eventId}`);
  redirect("/calendar");
}

export async function addRemarkAction(formData: FormData): Promise<void> {
  const user = await requireCurrentUser();
  requireRole(user, "add:remark");

  const input = remarkSchema.parse({
    eventId: stringValue(formData, "eventId"),
    sectionId: stringValue(formData, "sectionId"),
    body: stringValue(formData, "body"),
  });

  await addRemarkRecord(input, user.id!);
  revalidatePath("/calendar");
  revalidatePath(`/events/${input.eventId}`);
}

export async function updateRemarkAction(formData: FormData): Promise<void> {
  const user = await requireCurrentUser();
  const input = updateRemarkSchema.parse({
    eventId: stringValue(formData, "eventId"),
    remarkId: stringValue(formData, "remarkId"),
    sectionId: stringValue(formData, "sectionId"),
    body: stringValue(formData, "body"),
  });
  const event = await getEventDetail(input.eventId);
  const remark = event?.remarks.find((item) => item.id === input.remarkId);

  if (!event || !remark) {
    throw new Error("Section record was not found.");
  }

  if (!canManageSectionRecord(user, remark)) {
    throw new Error("You can only edit section records you created.");
  }

  await updateRemarkRecord(input, user.id!);
  revalidatePath("/calendar");
  revalidatePath(`/events/${input.eventId}`);
}

export async function deleteRemarkAction(formData: FormData): Promise<void> {
  const user = await requireCurrentUser();
  const input = deleteRemarkSchema.parse({
    eventId: stringValue(formData, "eventId"),
    remarkId: stringValue(formData, "remarkId"),
  });
  const event = await getEventDetail(input.eventId);
  const remark = event?.remarks.find((item) => item.id === input.remarkId);

  if (!event || !remark) {
    throw new Error("Section record was not found.");
  }

  if (!canManageSectionRecord(user, remark)) {
    throw new Error("You can only delete section records you created.");
  }

  await deleteRemarkRecord(input, user.id!);
  revalidatePath("/calendar");
  revalidatePath(`/events/${input.eventId}`);
}

export async function createSectionAction(formData: FormData): Promise<void> {
  const user = await requireCurrentUser();
  requireRole(user, "manage:sections");

  const input = sectionSchema.parse({
    name: stringValue(formData, "name"),
    color: stringValue(formData, "color"),
    description: stringValue(formData, "description"),
  });

  await createSectionRecord(input, user.id!);
  revalidatePath("/admin/sections");
  revalidatePath("/calendar");
}

export async function updateSectionAction(formData: FormData): Promise<void> {
  const user = await requireCurrentUser();
  requireRole(user, "manage:sections");

  const input = updateSectionSchema.parse({
    sectionId: stringValue(formData, "sectionId"),
    name: stringValue(formData, "name"),
    color: stringValue(formData, "color"),
    description: stringValue(formData, "description"),
  });

  await updateSectionRecord(input, user.id!);
  revalidatePath("/admin/sections");
  revalidatePath("/calendar");
}

export async function deactivateSectionAction(formData: FormData): Promise<void> {
  const user = await requireCurrentUser();
  requireRole(user, "manage:sections");

  const sectionId = idSchema.parse(stringValue(formData, "sectionId"));
  await deactivateSectionRecord(sectionId, user.id!);
  revalidatePath("/admin/sections");
  revalidatePath("/calendar");
}

export async function deleteSectionAction(formData: FormData): Promise<void> {
  const user = await requireCurrentUser();
  requireRole(user, "manage:sections");

  const sectionId = idSchema.parse(stringValue(formData, "sectionId"));
  await deactivateSectionRecord(sectionId, user.id!);
  revalidatePath("/admin/sections");
  revalidatePath("/calendar");
}

export async function restoreSectionAction(formData: FormData): Promise<void> {
  const user = await requireCurrentUser();
  requireRole(user, "manage:sections");

  const sectionId = idSchema.parse(stringValue(formData, "sectionId"));
  await restoreSectionRecord(sectionId, user.id!);
  revalidatePath("/admin/sections");
  revalidatePath("/calendar");
}

export async function createUserAction(formData: FormData): Promise<void> {
  const user = await requireCurrentUser();
  requireRole(user, "manage:users");

  const input = userSchema.parse({
    name: stringValue(formData, "name"),
    email: stringValue(formData, "email"),
    role: stringValue(formData, "role"),
  });

  const temporaryPassword = generateTemporaryPassword();
  await createNeonAuthUser({ ...input, password: temporaryPassword });
  const createdUser = await createUserRecord({ ...input, password: temporaryPassword }, user.id!);
  if (isNeonAuthConfigured()) {
    await requestNeonAuthPasswordReset(createdUser.email);
    await sendUserWelcomeEmail({
      to: createdUser.email,
      name: createdUser.name,
      email: createdUser.email,
      temporaryPassword,
      managedAuth: true,
    });
  } else {
    const invite = await requestPasswordResetRecord(createdUser.id, user.id!);
    await sendUserWelcomeEmail({
      to: createdUser.email,
      name: createdUser.name,
      email: createdUser.email,
      temporaryPassword,
      resetToken: invite.token,
      expiresAt: invite.expiresAt,
    });
  }
  revalidatePath("/admin/users");
}

export async function updateUserAction(formData: FormData): Promise<void> {
  const user = await requireCurrentUser();
  requireRole(user, "manage:users");

  const input = updateUserSchema.parse({
    userId: stringValue(formData, "userId"),
    name: stringValue(formData, "name"),
    email: stringValue(formData, "email"),
    role: stringValue(formData, "role"),
  });

  if (input.userId === user.id && input.role !== "admin") {
    throw new Error("You cannot remove admin access from your own active account.");
  }

  await updateUserRecord(input, user.id!);
  revalidatePath("/admin/users");
}

export async function requestPasswordResetAction(formData: FormData): Promise<void> {
  const user = await requireCurrentUser();
  requireRole(user, "manage:users");

  const userId = idSchema.parse(stringValue(formData, "userId"));
  const invite = await requestPasswordResetRecord(userId, user.id!);
  await sendPasswordResetEmail({
    to: invite.user.email,
    name: invite.user.name,
    token: invite.token,
    expiresAt: invite.expiresAt,
  });
  revalidatePath("/admin/users");
}

export async function deactivateUserAction(formData: FormData): Promise<void> {
  const user = await requireCurrentUser();
  requireRole(user, "manage:users");

  const userId = idSchema.parse(stringValue(formData, "userId"));
  if (userId === user.id) {
    throw new Error("You cannot remove your own active admin account.");
  }

  await deactivateUserRecord(userId, user.id!);
  revalidatePath("/admin/users");
}

export async function restoreUserAction(formData: FormData): Promise<void> {
  const user = await requireCurrentUser();
  requireRole(user, "manage:users");

  const userId = idSchema.parse(stringValue(formData, "userId"));

  await restoreUserRecord(userId, user.id!);
  revalidatePath("/admin/users");
}

export async function uploadAttachmentAction(formData: FormData): Promise<void> {
  const user = await requireCurrentUser();
  requireRole(user, "upload:attachment");

  const eventId = stringValue(formData, "eventId");
  const file = formData.get("attachment");
  if (!(file instanceof File)) {
    throw new Error("Select a file to upload.");
  }

  const policy = validateAttachmentPolicy({
    name: file.name,
    size: file.size,
    type: file.type,
  });
  if (!policy.ok) {
    throw new Error(policy.reason);
  }

  const uploaded = await uploadPrivateAttachment(file, eventId);
  await addAttachmentRecord({
    eventId,
    name: file.name,
    kind: policy.kind,
    bytes: file.size,
    mimeType: file.type,
    cloudinaryPublicId: uploaded.public_id,
    createdById: user.id!,
  });

  revalidatePath("/calendar");
  revalidatePath(`/events/${eventId}`);
}
