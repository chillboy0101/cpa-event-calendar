"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CalendarDays, Settings, ShieldCheck, Users } from "lucide-react";
import { cn } from "@/lib/utils";
import type { SessionUser, UserRole } from "@/lib/types";

const navItems: Array<{
  href: string;
  label: string;
  icon: typeof CalendarDays;
  roles: UserRole[];
}> = [
  { href: "/calendar", label: "Calendar", icon: CalendarDays, roles: ["admin", "staff"] },
  { href: "/admin/users", label: "Users", icon: Users, roles: ["admin"] },
  { href: "/admin/sections", label: "Sections", icon: Settings, roles: ["admin"] },
];

export function AppNav({
  user,
  orientation = "vertical",
}: {
  user: SessionUser;
  orientation?: "vertical" | "horizontal";
}) {
  const pathname = usePathname();

  return (
    <nav className={cn("flex gap-2", orientation === "vertical" ? "h-full flex-col" : "flex-row items-center")}>
      {navItems
        .filter((item) => item.roles.includes(user.role))
        .map((item) => {
          const Icon = item.icon;
          const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
          return (
            <Link
              key={item.href}
              href={item.href}
              title={item.label}
              className={cn(
                "flex h-10 w-10 items-center justify-center rounded-md transition",
                orientation === "vertical" && "text-white/85 hover:bg-white/10 hover:text-white",
                orientation === "horizontal" && "text-slate-600 hover:bg-surface-muted hover:text-gra-blue",
                active && orientation === "vertical" && "bg-white text-gra-blue shadow-sm hover:bg-white hover:text-gra-blue",
                active && orientation === "horizontal" && "bg-blue-50 text-gra-blue",
              )}
            >
              <Icon size={18} aria-hidden="true" />
              <span className="sr-only">{item.label}</span>
            </Link>
          );
        })}
      <div
        className={cn(
          "flex h-10 w-10 items-center justify-center rounded-md text-white/75",
          orientation === "vertical" && "mt-auto",
          orientation === "horizontal" && "hidden",
        )}
        title={user.role}
      >
        <ShieldCheck size={18} aria-hidden="true" />
        <span className="sr-only">{user.role}</span>
      </div>
    </nav>
  );
}
