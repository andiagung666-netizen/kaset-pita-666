import type { ButtonHTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/utils";

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: "primary" | "outline" | "ghost" | "inverse";
  size?: "sm" | "md" | "lg";
  children: ReactNode;
}

export function buttonClasses({
  variant = "primary",
  size = "md",
  className,
}: {
  variant?: ButtonProps["variant"];
  size?: ButtonProps["size"];
  className?: string;
} = {}) {
  const variantMap: Record<NonNullable<ButtonProps["variant"]>, string> = {
    primary:
      "bg-primary text-white border border-primary hover:bg-accent hover:border-accent",
    outline:
      "bg-transparent text-foreground border border-foreground hover:bg-foreground hover:text-background",
    ghost:
      "bg-transparent text-foreground border border-transparent hover:bg-surface",
    inverse:
      "bg-background text-foreground border border-background hover:bg-secondary",
  };

  const sizeMap: Record<NonNullable<ButtonProps["size"]>, string> = {
    sm: "px-3 py-2 text-[11px] tracking-[0.08em]",
    md: "px-5 py-2.5 text-xs tracking-[0.08em]",
    lg: "px-6 py-3.5 text-xs tracking-[0.1em]",
  };

  return cn(
    "inline-flex items-center justify-center gap-2 font-bold uppercase transition-colors duration-200 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary rounded-none",
    variantMap[variant],
    sizeMap[size],
    className
  );
}

export function Button({
  variant = "primary",
  size = "md",
  className,
  type = "button",
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={buttonClasses({ variant, size, className })}
      {...props}
    >
      {children}
    </button>
  );
}
