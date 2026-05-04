import { UsersAdminClient } from "@/components/admin/users-admin-client";
import { requireCurrentUser } from "@/lib/auth/session";
import { listUsers } from "@/lib/data/store";
import { requireRole } from "@/lib/rbac";

export default async function UsersPage() {
  const currentUser = await requireCurrentUser();
  requireRole(currentUser, "manage:users");
  const users = await listUsers();

  return <UsersAdminClient users={users} currentUser={currentUser} />;
}
