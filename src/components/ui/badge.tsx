import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

interface BadgeProps {
  variant?: "default" | "primary" | "dark" | "outline";
  className?: string;
  children: ReactNode;
}

export function Badge({
  variant = "default",
  className,
  children,
}: BadgeProps) {
  const styles: Record<NonNullable<BadgeProps["variant"]>, string> = {
    default: "bg-surface text-foreground border border-secondary",
    primary: "bg-primary text-white border border-primary",
    dark: "bg-foreground text-background border border-foreground",
    outline: "bg-transparent text-foreground border border-foreground/30",
  };

  return (
    <span
      className={cn(
        "inline-flex items-center px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.08em]",
        styles[variant],
        className
      )}
    >
      {children}
    </span>
  );
}
