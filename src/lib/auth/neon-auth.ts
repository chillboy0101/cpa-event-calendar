import { createNeonAuth, type NeonAuth } from "@neondatabase/auth/next/server";
import { appUrl } from "@/lib/email/urls";
import type { UserRole } from "@/lib/types";

let auth: NeonAuth | null = null;

function authBaseUrl(): string | null {
  return process.env.NEON_AUTH_BASE_URL?.trim() || null;
}

function authCookieSecret(): string | null {
  const secret = process.env.NEON_AUTH_COOKIE_SECRET?.trim();
  return secret && secret.length >= 32 ? secret : null;
}

export function isNeonAuthConfigured(): boolean {
  return Boolean(authBaseUrl() && authCookieSecret());
}

export function getNeonAuth(): NeonAuth {
  const baseUrl = authBaseUrl();
  const secret = authCookieSecret();

  if (!baseUrl || !secret) {
    throw new Error("Neon Auth is not configured. Set NEON_AUTH_BASE_URL and NEON_AUTH_COOKIE_SECRET.");
  }

  auth ??= createNeonAuth({
    baseUrl,
    cookies: {
      secret,
      sessionDataTtl: 300,
    },
  });

  return auth;
}

export async function signInWithNeonAuth(email: string, password: string): Promise<string | null> {
  if (!isNeonAuthConfigured()) return null;

  const origin = appUrl();
  const result = await getNeonAuth().signIn.email({
    email,
    password,
    callbackURL: `${origin}/calendar`,
    rememberMe: false,
    fetchOptions: {
      headers: {
        Origin: origin,
      },
    },
  });

  if (result.error || !result.data?.user?.email) {
    console.error("[CPA Event Calendar] Neon Auth sign in failed", result.error);
    return null;
  }

  return result.data.user.email.trim().toLowerCase();
}

export async function signOutOfNeonAuth(): Promise<void> {
  if (!isNeonAuthConfigured()) return;
  await getNeonAuth().signOut();
}

export async function createNeonAuthUser(input: {
  email: string;
  name: string;
  password: string;
  role: UserRole;
}): Promise<void> {
  if (!isNeonAuthConfigured()) return;

  const result = await getNeonAuth().admin.createUser({
    email: input.email,
    name: input.name,
    password: input.password,
    role: input.role === "admin" ? "admin" : "user",
    data: {
      appRole: input.role,
      workspace: "gra-cpa",
    },
  });

  if (result.error) {
    throw new Error(result.error.message || "Neon Auth user could not be created.");
  }
}

export async function requestNeonAuthPasswordReset(email: string): Promise<boolean> {
  if (!isNeonAuthConfigured()) return false;

  const result = await getNeonAuth().requestPasswordReset({
    email,
    redirectTo: `${appUrl()}/login?reset=complete`,
  });

  if (result.error) {
    throw new Error(result.error.message || "Neon Auth password reset email could not be sent.");
  }

  return true;
}
