"use client";

import { LockKeyhole } from "lucide-react";
import { useActionState, useState } from "react";
import { signInWithFeedbackAction, type SignInFormState } from "@/app/actions/auth";
import { Button } from "@/components/ui/button";

type LoginFormProps = {
  reset?: string;
};

const initialState: SignInFormState = { status: "idle" };

export function LoginForm({ reset }: LoginFormProps) {
  const [state, formAction, pending] = useActionState(signInWithFeedbackAction, initialState);
  const [dismissedErrorAt, setDismissedErrorAt] = useState<number | undefined>();
  const showError = state.status === "error" && state.submittedAt !== dismissedErrorAt;

  function handleFieldChange() {
    if (state.status === "error") setDismissedErrorAt(state.submittedAt);
  }

  return (
    <form action={formAction} className="space-y-5">
      <div>
        <label htmlFor="email" className="mb-2 block text-sm font-medium text-slate-700">
          Email
        </label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          defaultValue={state.email ?? ""}
          aria-invalid={Boolean(showError && state.fieldErrors?.email)}
          aria-describedby={showError && state.fieldErrors?.email ? "email-error" : undefined}
          onChange={handleFieldChange}
          className="h-11 w-full rounded-md border border-border bg-white px-3 text-sm outline-none transition focus:border-gra-blue focus:ring-2 focus:ring-blue-100"
          required
        />
        {showError && state.fieldErrors?.email ? (
          <p id="email-error" className="mt-2 text-xs font-medium text-red-700">
            {state.fieldErrors.email}
          </p>
        ) : null}
      </div>
      <div>
        <label htmlFor="password" className="mb-2 block text-sm font-medium text-slate-700">
          Password
        </label>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          aria-invalid={Boolean(showError && state.fieldErrors?.password)}
          aria-describedby={showError && state.fieldErrors?.password ? "password-error" : undefined}
          onChange={handleFieldChange}
          className="h-11 w-full rounded-md border border-border bg-white px-3 text-sm outline-none transition focus:border-gra-blue focus:ring-2 focus:ring-blue-100"
          required
        />
        {showError && state.fieldErrors?.password ? (
          <p id="password-error" className="mt-2 text-xs font-medium text-red-700">
            {state.fieldErrors.password}
          </p>
        ) : null}
      </div>
      <div aria-live="polite" className="min-h-0">
        {showError ? (
          <p className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">{state.message}</p>
        ) : null}
        {reset === "complete" ? (
          <p className="rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
            Password updated. Sign in with your new password.
          </p>
        ) : null}
        {reset === "sent" ? (
          <p className="rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
            Check your email for the secure password setup link.
          </p>
        ) : null}
      </div>
      <Button className="w-full" disabled={pending}>
        <LockKeyhole size={16} aria-hidden="true" />
        {pending ? "Signing in..." : "Sign in"}
      </Button>
    </form>
  );
}
