import Image from "next/image";
import { redirect } from "next/navigation";
import { LockKeyhole } from "lucide-react";
import { signInAction } from "@/app/actions/auth";
import { Button } from "@/components/ui/button";
import { getCurrentUser } from "@/lib/auth/session";

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; reset?: string }>;
}) {
  const user = await getCurrentUser();
  if (user) redirect("/calendar");

  const params = await searchParams;

  return (
    <main className="relative flex min-h-[100dvh] items-center justify-center overflow-hidden bg-background px-5 py-8 sm:px-6">
      <div className="pointer-events-none absolute inset-0 z-0" aria-hidden="true">
        <Image
          src="/brand/gra-secondary-watermark.png"
          alt=""
          fill
          priority
          sizes="100vw"
          className="scale-[1.75] object-contain opacity-[0.09] sm:scale-[1.45] lg:scale-[1.22]"
        />
      </div>
      <div className="pointer-events-none absolute inset-0 z-0 bg-white/35" aria-hidden="true" />

      <section className="relative z-10 flex w-full items-center justify-center">
        <div className="w-full max-w-md rounded-lg border border-border bg-white/92 p-6 shadow-sm backdrop-blur-sm sm:p-8">
          <div className="mb-8 flex items-center justify-center gap-3 text-center">
            <Image src="/brand/gra-logo.png" alt="GRA" width={132} height={50} priority className="h-12 w-auto" />
            <div className="border-l border-border pl-3">
              <p className="text-sm font-semibold text-slate-900">CPA Event Calendar</p>
            </div>
          </div>

          <form action={signInAction} className="space-y-5">
            <div>
              <label htmlFor="email" className="mb-2 block text-sm font-medium text-slate-700">
                Email
              </label>
              <input
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                className="h-11 w-full rounded-md border border-border bg-white px-3 text-sm outline-none transition focus:border-gra-blue focus:ring-2 focus:ring-blue-100"
                required
              />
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
                className="h-11 w-full rounded-md border border-border bg-white px-3 text-sm outline-none transition focus:border-gra-blue focus:ring-2 focus:ring-blue-100"
                required
              />
            </div>
            {params.error === "invalid" ? (
              <p className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                Invalid email or password.
              </p>
            ) : null}
            {params.reset === "complete" ? (
              <p className="rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
                Password updated. Sign in with your new password.
              </p>
            ) : null}
            {params.reset === "sent" ? (
              <p className="rounded-md border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
                Check your email for the secure password setup link.
              </p>
            ) : null}
            <Button className="w-full">
              <LockKeyhole size={16} aria-hidden="true" />
              Sign in
            </Button>
          </form>
        </div>
      </section>
    </main>
  );
}
