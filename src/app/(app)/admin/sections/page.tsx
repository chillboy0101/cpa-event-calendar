import { SectionsAdminClient } from "@/components/admin/sections-admin-client";
import { requireCurrentUser } from "@/lib/auth/session";
import { listActiveSections } from "@/lib/data/store";
import { requireRole } from "@/lib/rbac";

export default async function SectionsPage() {
  const currentUser = await requireCurrentUser();
  requireRole(currentUser, "manage:sections");
  const sections = await listActiveSections();

  return <SectionsAdminClient sections={sections} />;
}
