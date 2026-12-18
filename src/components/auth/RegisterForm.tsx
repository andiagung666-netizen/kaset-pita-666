"use client";

import { useState, useTransition } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { registerAction } from "@/features/customers/actions";
import { Button } from "@/components/ui/button";
import { ErrorState, SuccessBanner } from "@/components/ui/state-feedback";

export function RegisterForm({ supabaseReady }: { supabaseReady: boolean }) {
  const t = useTranslations("auth");
  const [feedback, setFeedback] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);
  const [isPending, startTransition] = useTransition();

  const handleSubmit = (formData: FormData) => {
    setFeedback(null);
    startTransition(async () => {
      const res = await registerAction(formData);
      setFeedback(res);
    });
  };

  return (
    <div className="mx-auto max-w-md border border-secondary bg-surface p-6 sm:p-8">
      <h1 className="text-2xl font-black uppercase tracking-[0.02em] text-ivory">
        {t("registerTitle")}
      </h1>
      <p className="mt-2 text-xs leading-relaxed text-muted">
        {t("registerSubtitle")}
      </p>

      {!supabaseReady ? (
        <div className="mt-4 border border-primary/50 bg-primary/10 p-3 font-mono text-[11px] text-ivory">
          {t("supabaseNotConfigured")}
        </div>
      ) : null}

      <form action={handleSubmit} className="mt-6 space-y-4">
        <div>
          <label
            htmlFor="register-name"
            className="block font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-ivory"
          >
            {t("fullName")}
          </label>
          <input
            id="register-name"
            name="fullName"
            type="text"
            required
            minLength={2}
            autoComplete="name"
            className="mt-1.5 w-full border border-secondary bg-background px-3.5 py-2.5 text-sm text-ivory focus:border-primary focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor="register-email"
            className="block font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-ivory"
          >
            {t("email")}
          </label>
          <input
            id="register-email"
            name="email"
            type="email"
            required
            autoComplete="email"
            className="mt-1.5 w-full border border-secondary bg-background px-3.5 py-2.5 text-sm text-ivory focus:border-primary focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor="register-password"
            className="block font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-ivory"
          >
            {t("password")}
          </label>
          <input
            id="register-password"
            name="password"
            type="password"
            required
            minLength={8}
            autoComplete="new-password"
            className="mt-1.5 w-full border border-secondary bg-background px-3.5 py-2.5 text-sm text-ivory focus:border-primary focus:outline-none"
          />
        </div>

        <div>
          <label
            htmlFor="register-confirm"
            className="block font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-ivory"
          >
            {t("confirmPassword")}
          </label>
          <input
            id="register-confirm"
            name="confirmPassword"
            type="password"
            required
            minLength={8}
            autoComplete="new-password"
            className="mt-1.5 w-full border border-secondary bg-background px-3.5 py-2.5 text-sm text-ivory focus:border-primary focus:outline-none"
          />
        </div>

        {feedback ? (
          feedback.ok ? (
            <SuccessBanner message={feedback.message} />
          ) : (
            <ErrorState title="Register" description={feedback.message} />
          )
        ) : null}

        <Button
          type="submit"
          variant="primary"
          size="lg"
          disabled={isPending}
          className="w-full"
        >
          {t("registerCta")}
        </Button>
      </form>

      <div className="mt-5 border-t border-secondary pt-4 text-center text-xs">
        <Link
          href="/login"
          className="font-mono text-[11px] font-bold text-neon hover:underline"
        >
          {t("hasAccount")}
        </Link>
      </div>
    </div>
  );
}
