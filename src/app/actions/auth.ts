"use server";

import { redirect } from "next/navigation";
import { authenticateCredentials } from "@/lib/auth/credentials";
import { isNeonAuthConfigured, requestNeonAuthPasswordReset, signOutOfNeonAuth } from "@/lib/auth/neon-auth";
import { createSession, destroyCurrentSession, setSessionCookie } from "@/lib/auth/session";
import { completePasswordResetRecord, requestPasswordResetRecord } from "@/lib/data/store";

export async function signInAction(formData: FormData): Promise<void> {
  const email = String(formData.get("email") ?? "");
  const password = String(formData.get("password") ?? "");
  const user = await authenticateCredentials(email, password);

  if (!user?.id) {
    redirect("/login?error=invalid");
  }

  if (user.mustChangePassword) {
    if (isNeonAuthConfigured() && user.email) {
      await requestNeonAuthPasswordReset(user.email);
      await signOutOfNeonAuth();
      redirect("/login?reset=sent");
    }

    const invite = await requestPasswordResetRecord(user.id, user.id);
    redirect(`/reset-password?token=${encodeURIComponent(invite.token)}&firstLogin=1`);
  }

  const session = await createSession(user.id);
  await setSessionCookie(session.token, session.expiresAt);
  redirect("/calendar");
}

export async function signOutAction(): Promise<void> {
  await signOutOfNeonAuth();
  await destroyCurrentSession();
  redirect("/login");
}

export async function completePasswordResetAction(formData: FormData): Promise<void> {
  const token = String(formData.get("token") ?? "");
  const password = String(formData.get("password") ?? "");
  const confirmPassword = String(formData.get("confirmPassword") ?? "");

  if (!token || password.length < 10 || password !== confirmPassword) {
    redirect(`/reset-password?token=${encodeURIComponent(token)}&error=invalid`);
  }

  try {
    await completePasswordResetRecord({ token, password });
  } catch {
    redirect("/reset-password?error=expired");
  }

  redirect("/login?reset=complete");
}
