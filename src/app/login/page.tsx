import Image from "next/image";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/auth/login-form";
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

          <LoginForm reset={params.reset} />
        </div>
      </section>
    </main>
  );
}
