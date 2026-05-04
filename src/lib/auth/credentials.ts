import { eq } from "drizzle-orm";
import { getDb, hasDatabaseUrl } from "@/lib/db";
import { users } from "@/lib/db/schema";
import { getMemoryStore } from "@/lib/data/memory-store";
import { getUserByEmailRecord } from "@/lib/data/store";
import { isNeonAuthConfigured, signInWithNeonAuth, signOutOfNeonAuth } from "@/lib/auth/neon-auth";
import { verifyPassword } from "@/lib/auth/password";
import type { SessionUser } from "@/lib/types";

export async function authenticateCredentials(email: string, password: string): Promise<SessionUser | null> {
  const normalizedEmail = email.trim().toLowerCase();

  if (isNeonAuthConfigured()) {
    const authenticatedEmail = await signInWithNeonAuth(normalizedEmail, password);

    if (authenticatedEmail) {
      const user = await getUserByEmailRecord(authenticatedEmail);
      if (!user?.isActive) {
        await signOutOfNeonAuth();
        return null;
      }

      return {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        mustChangePassword: user.mustChangePassword,
      };
    }

    console.warn("[CPA Event Calendar] Neon Auth returned no user; using app credential verification.");
  }

  if (!hasDatabaseUrl()) {
    const memoryUser = await getMemoryStore().findUserByEmail(normalizedEmail);
    if (!memoryUser || !memoryUser.isActive || memoryUser.password !== password) return null;

    return {
      id: memoryUser.id,
      name: memoryUser.name,
      email: memoryUser.email,
      role: memoryUser.role,
      mustChangePassword: memoryUser.mustChangePassword,
    };
  }

  const db = getDb();
  const [user] = await db.select().from(users).where(eq(users.email, normalizedEmail)).limit(1);

  if (!user || !user.isActive) return null;
  const passwordOk = await verifyPassword(user.passwordHash, password);
  if (!passwordOk) return null;

  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    mustChangePassword: user.mustChangePassword,
  };
}
