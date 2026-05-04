import crypto from "node:crypto";
import { and, eq, gt } from "drizzle-orm";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getMemoryStore } from "@/lib/data/memory-store";
import { getDb, hasDatabaseUrl } from "@/lib/db";
import { sessions, users } from "@/lib/db/schema";
import type { SessionUser } from "@/lib/types";

export const sessionCookieName = "gra_cpa_session";
const sessionDurationMs = 1000 * 60 * 60 * 8;
const localSessionPrefix = "local";

function hashSessionToken(token: string): string {
  return crypto.createHash("sha256").update(token).digest("hex");
}

function getLocalSessionSecret(): string {
  return process.env.AUTH_SECRET ?? "gra-cpa-local-development-session-secret";
}

function signLocalSessionPayload(payload: string): string {
  return crypto.createHmac("sha256", getLocalSessionSecret()).update(payload).digest("base64url");
}

export function createLocalSessionToken(userId: string, expiresAt: Date): string {
  const payload = Buffer.from(`${userId}:${expiresAt.getTime()}`, "utf8").toString("base64url");
  return `${localSessionPrefix}.${payload}.${signLocalSessionPayload(payload)}`;
}

export function readLocalSessionUserId(token: string): string | null {
  const [prefix, payload, signature] = token.split(".");
  if (prefix !== localSessionPrefix || !payload || !signature) return null;

  const expectedSignature = signLocalSessionPayload(payload);
  const provided = Buffer.from(signature);
  const expected = Buffer.from(expectedSignature);
  if (provided.length !== expected.length || !crypto.timingSafeEqual(provided, expected)) return null;

  const decoded = Buffer.from(payload, "base64url").toString("utf8");
  const separator = decoded.lastIndexOf(":");
  if (separator === -1) return null;

  const userId = decoded.slice(0, separator);
  const expiresAt = Number(decoded.slice(separator + 1));
  if (!userId || !Number.isFinite(expiresAt) || expiresAt < Date.now()) return null;

  return userId;
}

export async function createSession(userId: string): Promise<{ token: string; expiresAt: Date }> {
  const expiresAt = new Date(Date.now() + sessionDurationMs);

  if (!hasDatabaseUrl()) {
    return { token: createLocalSessionToken(userId, expiresAt), expiresAt };
  }

  const token = crypto.randomBytes(32).toString("base64url");
  await getDb().insert(sessions).values({
    id: hashSessionToken(token),
    userId,
    expiresAt,
  });

  return { token, expiresAt };
}

export async function setSessionCookie(token: string, expiresAt: Date): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(sessionCookieName, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    expires: expiresAt,
  });
}

export async function clearSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(sessionCookieName);
}

export async function getCurrentUser(): Promise<SessionUser | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(sessionCookieName)?.value;
  if (!token) return null;

  if (!hasDatabaseUrl()) {
    const userId = readLocalSessionUserId(token);
    if (!userId) return null;

    const user = await getMemoryStore().getUserById(userId);
    if (!user || !user.isActive) return null;

    return {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
      mustChangePassword: user.mustChangePassword,
    };
  }

  const db = getDb();
  const [row] = await db
    .select({
      id: users.id,
      name: users.name,
      email: users.email,
      role: users.role,
      mustChangePassword: users.mustChangePassword,
    })
    .from(sessions)
    .innerJoin(users, eq(sessions.userId, users.id))
    .where(and(eq(sessions.id, hashSessionToken(token)), gt(sessions.expiresAt, new Date()), eq(users.isActive, true)))
    .limit(1);

  return row ?? null;
}

export async function destroyCurrentSession(): Promise<void> {
  const cookieStore = await cookies();
  const token = cookieStore.get(sessionCookieName)?.value;

  if (token) {
    if (hasDatabaseUrl()) {
      await getDb().delete(sessions).where(eq(sessions.id, hashSessionToken(token)));
    } else {
      await getMemoryStore().deleteSession(token);
    }
  }

  await clearSessionCookie();
}

export async function requireCurrentUser(): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user;
}
