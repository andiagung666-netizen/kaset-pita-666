import type { ReactNode } from "react";
import { AlertCircle, CheckCircle2, Disc3 } from "lucide-react";
import { cn } from "@/lib/utils";

export function EmptyState({
  title,
  description,
  action,
  className,
}: {
  title: string;
  description: string;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center border border-secondary bg-surface-elevated px-6 py-12 text-center",
        className
      )}
    >
      <Disc3 className="mb-3 h-8 w-8 text-muted" aria-hidden="true" />
      <h3 className="text-sm font-bold uppercase tracking-[0.06em] text-foreground">
        {title}
      </h3>
      <p className="mt-1.5 max-w-md text-sm text-muted">{description}</p>
      {action ? <div className="mt-5">{action}</div> : null}
    </div>
  );
}

export function ErrorState({
  title,
  description,
  action,
  className,
}: {
  title: string;
  description: string;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div
      role="alert"
      className={cn(
        "flex items-start gap-3 border border-primary bg-primary/5 px-4 py-3 text-left",
        className
      )}
    >
      <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-primary" aria-hidden="true" />
      <div className="flex-1">
        <p className="text-xs font-bold uppercase tracking-[0.06em] text-primary">
          {title}
        </p>
        <p className="mt-1 text-sm text-foreground">{description}</p>
        {action ? <div className="mt-3">{action}</div> : null}
      </div>
    </div>
  );
}

export function SuccessBanner({
  message,
  className,
}: {
  message: string;
  className?: string;
}) {
  return (
    <div
      role="status"
      className={cn(
        "flex items-center gap-2.5 border border-foreground/20 bg-surface px-4 py-2.5 text-sm text-foreground",
        className
      )}
    >
      <CheckCircle2 className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
      <span>{message}</span>
    </div>
  );
}
