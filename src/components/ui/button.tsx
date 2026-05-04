import type { ButtonHTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/utils";

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "ghost" | "danger";
  children: ReactNode;
};

export function Button({ className, variant = "primary", children, ...props }: ButtonProps) {
  return (
    <button
      className={cn(
        "inline-flex h-10 items-center justify-center gap-2 rounded-md px-4 text-sm font-semibold transition",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-gra-blue",
        variant === "primary" && "bg-gra-blue text-white shadow-sm hover:bg-gra-blue-dark",
        variant === "secondary" && "border border-border bg-white text-slate-800 hover:bg-surface-muted",
        variant === "ghost" && "text-slate-700 hover:bg-surface-muted",
        variant === "danger" && "bg-danger text-white hover:bg-red-800",
        className,
      )}
      {...props}
    >
      {children}
    </button>
  );
}
