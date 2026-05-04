import Image from "next/image";
import Link from "next/link";
import { LogIn, LogOut } from "lucide-react";
import { signOutAction } from "@/app/actions/auth";
import { AppNav } from "@/components/app-nav";
import { Button } from "@/components/ui/button";
import type { SessionUser } from "@/lib/types";

export function AppShell({
  user,
  children,
}: {
  user: SessionUser | null;
  children: React.ReactNode;
}) {
  const showNavigation = user?.role === "admin";

  return (
    <div className="min-h-screen bg-background">
      {showNavigation ? (
        <aside className="fixed inset-y-0 left-0 z-20 hidden w-16 flex-col bg-gra-blue px-3 py-4 shadow-xl md:flex">
          <AppNav user={user as SessionUser} />
        </aside>
      ) : null}

      <div className={showNavigation ? "min-h-screen md:pl-16" : "min-h-screen"}>
        <header className="sticky top-0 z-10 border-b border-border bg-white/95 backdrop-blur">
          <div className="flex h-16 items-center justify-between px-4 md:px-6">
            <div className="flex min-w-0 items-center gap-3">
              <Image src="/brand/gra-logo.png" alt="GRA" width={112} height={42} priority className="h-10 w-auto" />
              <div className="min-w-0 border-l border-border pl-3">
                <p className="truncate text-sm font-semibold text-slate-900">CPA Event Calendar</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              {user ? (
                <>
                  <div className="hidden text-right sm:block">
                    <p className="text-sm font-semibold text-slate-900">{user.name}</p>
                    <p className="text-xs capitalize text-slate-500">{user.role}</p>
                  </div>
                  <form action={signOutAction}>
                    <Button className="h-9 px-3" title="Sign out">
                      <LogOut size={16} aria-hidden="true" />
                      <span className="hidden sm:inline">Sign out</span>
                    </Button>
                  </form>
                </>
              ) : null}
              {!user ? (
                <Link
                  href="/login"
                  className="inline-flex h-9 items-center justify-center gap-2 rounded-md bg-gra-blue px-3 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-200"
                >
                  <LogIn size={16} aria-hidden="true" />
                  Sign in
                </Link>
              ) : null}
            </div>
          </div>
        </header>

        <main className={showNavigation ? "px-4 py-4 pb-24 md:px-6 md:py-6" : "px-4 py-4 md:px-6 md:py-6"}>
          {children}
        </main>
      </div>

      {showNavigation ? (
        <nav className="fixed inset-x-3 bottom-3 z-30 flex justify-center rounded-lg border border-border bg-white p-2 shadow-xl md:hidden">
          <AppNav user={user as SessionUser} orientation="horizontal" />
        </nav>
      ) : null}
    </div>
  );
}
