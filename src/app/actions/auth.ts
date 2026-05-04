"use server";

import { redirect } from "next/navigation";
import { authenticateCredentials } from "@/lib/auth/credentials";
import { isNeonAuthConfigured, requestNeonAuthPasswordReset, signOutOfNeonAuth } from "@/lib/auth/neon-auth";
import { createSession, destroyCurrentSession, setSessionCookie } from "@/lib/auth/session";
import { completePasswordResetRecord, requestPasswordResetRecord } from "@/lib/data/store";

export type SignInFormState = {
  status: "idle" | "error";
  message?: string;
  email?: string;
  fieldErrors?: {
    email?: string;
    password?: string;
  };
  submittedAt?: number;
};

const initialSignInState: SignInFormState = { status: "idle" };

function signInError(message: string, email: string, fieldErrors?: SignInFormState["fieldErrors"]): SignInFormState {
  return {
    status: "error",
    message,
    email,
    fieldErrors,
    submittedAt: Date.now(),
  };
}

async function completeSignIn(email: string, password: string): Promise<SignInFormState> {
  const trimmedEmail = email.trim().toLowerCase();

  if (!trimmedEmail || !password) {
    return signInError("Enter your email and password to continue.", trimmedEmail, {
      email: !trimmedEmail ? "Email is required." : undefined,
      password: !password ? "Password is required." : undefined,
    });
  }

  let user;
  try {
    user = await authenticateCredentials(trimmedEmail, password);
  } catch (error) {
    console.error("[CPA Event Calendar] Sign in failed", error);
    return signInError(
      "The authentication service could not complete the request. Please try again in a moment.",
      trimmedEmail,
    );
  }

  if (!user?.id) {
    return signInError("We could not sign you in. Check the email and password, then try again.", trimmedEmail);
  }

  if (user.mustChangePassword) {
    if (isNeonAuthConfigured() && user.email) {
      try {
        await requestNeonAuthPasswordReset(user.email);
        await signOutOfNeonAuth();
      } catch (error) {
        console.error("[CPA Event Calendar] Password setup email failed", error);
        return signInError(
          "Your account needs a password setup link, but the email could not be sent. Ask an administrator to check email settings.",
          trimmedEmail,
        );
      }
      redirect("/login?reset=sent");
    }

    const invite = await requestPasswordResetRecord(user.id, user.id);
    redirect(`/reset-password?token=${encodeURIComponent(invite.token)}&firstLogin=1`);
  }

  const session = await createSession(user.id);
  await setSessionCookie(session.token, session.expiresAt);
  redirect("/calendar");
}

export async function signInAction(formData: FormData): Promise<void> {
  const email = String(formData.get("email") ?? "");
  const password = String(formData.get("password") ?? "");
  const result = await completeSignIn(email, password);

  if (result.status === "error") {
    redirect(`/login?error=${encodeURIComponent(result.message ?? "Unable to sign in.")}`);
  }
}

export async function signInWithFeedbackAction(
  previousState: SignInFormState = initialSignInState,
  formData: FormData,
): Promise<SignInFormState> {
  void previousState;
  const email = String(formData.get("email") ?? "");
  const password = String(formData.get("password") ?? "");
  return completeSignIn(email, password);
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
