import type { SessionUser } from "@/lib/types";

export type Permission =
  | "create:event"
  | "confirm:event"
  | "complete:event"
  | "cancel:event"
  | "add:remark"
  | "upload:attachment"
  | "manage:sections"
  | "manage:users";

const permissionsByRole: Record<SessionUser["role"], Permission[]> = {
  admin: [
    "create:event",
    "confirm:event",
    "complete:event",
    "cancel:event",
    "add:remark",
    "upload:attachment",
    "manage:sections",
    "manage:users",
  ],
  staff: ["create:event", "add:remark", "upload:attachment"],
};

const permissionLabels: Record<Permission, string> = {
  "create:event": "create events",
  "confirm:event": "confirm events",
  "complete:event": "complete events",
  "cancel:event": "cancel events",
  "add:remark": "add remarks",
  "upload:attachment": "upload attachments",
  "manage:sections": "manage sections",
  "manage:users": "manage users",
};

export function canPerform(user: Pick<SessionUser, "role"> | null | undefined, permission: Permission): boolean {
  if (!user) return false;
  return permissionsByRole[user.role].includes(permission);
}

export function requireRole(user: Pick<SessionUser, "role"> | null | undefined, permission: Permission): void {
  if (!canPerform(user, permission)) {
    throw new Error(`You do not have permission to ${permissionLabels[permission]}.`);
  }
}
