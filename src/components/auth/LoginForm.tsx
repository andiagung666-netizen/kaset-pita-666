"use client";

import { useState, useTransition } from "react";
import { useTranslations } from "next-intl";
import { Link, useRouter } from "@/i18n/navigation";
import { loginAction, resetPasswordAction } from "@/features/customers/actions";
import { Button } from "@/components/ui/button";
import { ErrorState, SuccessBanner } from "@/components/ui/state-feedback";

export function LoginForm({ supabaseReady }: { supabaseReady: boolean }) {
  const t = useTranslations("auth");
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "reset">("login");
  const [feedback, setFeedback] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);
  const [isPending, startTransition] = useTransition();

  const handleSubmit = (formData: FormData) => {
    setFeedback(null);
    startTransition(async () => {
      const res =
        mode === "login"
          ? await loginAction(formData)
          : await resetPasswordAction(formData);
      setFeedback(res);
      if (res.ok && mode === "login") {
        router.push("/account");
        router.refresh();
      }
    });
  };

  return (
    <div className="mx-auto max-w-md border border-secondary bg-surface p-6 sm:p-8">
      <h1 className="text-2xl font-black uppercase tracking-[0.02em] text-ivory">
        {t("loginTitle")}
      </h1>
      <p className="mt-2 text-xs leading-relaxed text-muted">
        {t("loginSubtitle")}
      </p>

      {!supabaseReady ? (
        <div className="mt-4 border border-primary/50 bg-primary/10 p-3 font-mono text-[11px] text-ivory">
          {t("supabaseNotConfigured")}
        </div>
      ) : null}

      <form action={handleSubmit} className="mt-6 space-y-4">
        <div>
          <label
            htmlFor="login-email"
            className="block font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-ivory"
          >
            {t("email")}
          </label>
          <input
            id="login-email"
            name="email"
            type="email"
            required
            autoComplete="email"
            className="mt-1.5 w-full border border-secondary bg-background px-3.5 py-2.5 text-sm text-ivory focus:border-primary focus:outline-none"
          />
        </div>

        {mode === "login" ? (
          <div>
            <label
              htmlFor="login-password"
              className="block font-mono text-[11px] font-semibold uppercase tracking-[0.08em] text-ivory"
            >
              {t("password")}
            </label>
            <input
              id="login-password"
              name="password"
              type="password"
              required
              minLength={8}
              autoComplete="current-password"
              className="mt-1.5 w-full border border-secondary bg-background px-3.5 py-2.5 text-sm text-ivory focus:border-primary focus:outline-none"
            />
          </div>
        ) : null}

        {feedback ? (
          feedback.ok ? (
            <SuccessBanner message={feedback.message} />
          ) : (
            <ErrorState title="Auth" description={feedback.message} />
          )
        ) : null}

        <Button
          type="submit"
          variant="primary"
          size="lg"
          disabled={isPending}
          className="w-full"
        >
          {mode === "login" ? t("loginCta") : t("sendResetLink")}
        </Button>
      </form>

      <div className="mt-5 flex items-center justify-between border-t border-secondary pt-4 text-xs">
        <button
          type="button"
          onClick={() => {
            setMode(mode === "login" ? "reset" : "login");
            setFeedback(null);
          }}
          className="font-mono text-[11px] text-muted hover:text-neon cursor-pointer"
        >
          {mode === "login" ? t("forgotPassword") : t("backToLogin")}
        </button>

        <Link
          href="/register"
          className="font-mono text-[11px] font-bold text-neon hover:underline"
        >
          {t("noAccount")}
        </Link>
      </div>

      <p className="mt-4 text-[11px] text-muted">{t("guestNote")}</p>
    </div>
  );
}
