import type { AttachmentKind } from "@/lib/types";

export const maxAttachmentBytes = 25 * 1024 * 1024;

const documentTypes = new Set([
  "application/pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  "application/vnd.openxmlformats-officedocument.presentationml.presentation",
]);

const imageTypes = new Set(["image/jpeg", "image/png", "image/webp"]);

type AttachmentCandidate = {
  name: string;
  size: number;
  type: string;
};

export type AttachmentPolicyResult =
  | { ok: true; kind: AttachmentKind }
  | { ok: false; reason: string };

export function validateAttachmentPolicy(file: AttachmentCandidate): AttachmentPolicyResult {
  if (file.size <= 0) {
    return { ok: false, reason: "The selected file is empty." };
  }

  if (file.size > maxAttachmentBytes) {
    return { ok: false, reason: "Files must be 25 MB or smaller." };
  }

  if (documentTypes.has(file.type)) {
    return { ok: true, kind: "document" };
  }

  if (imageTypes.has(file.type)) {
    return { ok: true, kind: "image" };
  }

  return { ok: false, reason: "Only PDF, Office documents, JPEG, PNG, and WebP files are allowed." };
}

export function buildPrivateCloudinaryFolder(eventId: string): string {
  return `gra/cpa-event-calendar/events/${eventId}/private`;
}

export function buildAttachmentPublicId(eventId: string, fileName: string): string {
  const safeName = fileName
    .toLowerCase()
    .replace(/\.[^.]+$/, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");

  return `${buildPrivateCloudinaryFolder(eventId)}/${crypto.randomUUID()}-${safeName || "attachment"}`;
}
