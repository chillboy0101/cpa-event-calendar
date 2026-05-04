import Image from "next/image";
import Link from "next/link";
import { KeyRound } from "lucide-react";
import { completePasswordResetAction } from "@/app/actions/auth";
import { Button } from "@/components/ui/button";

export default async function ResetPasswordPage({
  searchParams,
}: {
  searchParams: Promise<{ token?: string; error?: string; firstLogin?: string }>;
}) {
  const params = await searchParams;
  const token = params.token ?? "";
  const isFirstLogin = params.firstLogin === "1";

  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-6 py-10">
      <section className="w-full max-w-md rounded-lg border border-border bg-white p-8 shadow-sm">
        <div className="mb-8 flex items-center gap-3">
          <Image src="/brand/gra-logo.png" alt="GRA" width={132} height={50} priority className="h-12 w-auto" />
          <div className="border-l border-border pl-3">
            <p className="text-sm font-semibold text-slate-900">CPA Event Calendar</p>
            <p className="text-xs text-slate-500">Password access</p>
          </div>
        </div>

        <div className="mb-5">
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-slate-500">Account Security</p>
          <h1 className="mt-2 text-2xl font-semibold text-slate-950">{isFirstLogin ? "Set Your Password" : "Reset Password"}</h1>
          <p className="mt-2 text-sm leading-6 text-slate-600">
            {isFirstLogin
              ? "Set your own password before entering the CPA Event Calendar system."
              : "Set a new password for your CPA Event Calendar account."}
          </p>
        </div>

        {!token ? (
          <div className="space-y-4">
            <p className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">
              This reset link is missing or has expired. Ask an administrator to send a new reset email.
            </p>
            <Link href="/login" className="inline-flex text-sm font-semibold text-gra-blue hover:underline">
              Return to sign in
            </Link>
          </div>
        ) : (
          <form action={completePasswordResetAction} className="space-y-5">
            <input type="hidden" name="token" value={token} />
            <div>
              <label htmlFor="password" className="mb-2 block text-sm font-medium text-slate-700">
                New password
              </label>
              <input
                id="password"
                name="password"
                type="password"
                autoComplete="new-password"
                minLength={10}
                className="h-11 w-full rounded-md border border-border bg-white px-3 text-sm outline-none transition focus:border-gra-blue focus:ring-2 focus:ring-blue-100"
                required
              />
            </div>
            <div>
              <label htmlFor="confirmPassword" className="mb-2 block text-sm font-medium text-slate-700">
                Confirm password
              </label>
              <input
                id="confirmPassword"
                name="confirmPassword"
                type="password"
                autoComplete="new-password"
                minLength={10}
                className="h-11 w-full rounded-md border border-border bg-white px-3 text-sm outline-none transition focus:border-gra-blue focus:ring-2 focus:ring-blue-100"
                required
              />
            </div>
            {params.error === "invalid" ? (
              <p className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                Enter matching passwords with at least 10 characters.
              </p>
            ) : null}
            {params.error === "expired" ? (
              <p className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                This reset link is invalid or has expired.
              </p>
            ) : null}
            <Button className="w-full">
              <KeyRound size={16} aria-hidden="true" />
              Reset Password
            </Button>
          </form>
        )}
      </section>
    </main>
  );
}
