"use client";

import { useState, useTransition, type FormEvent } from "react";
import { Eye, EyeOff } from "lucide-react";
import { useTranslations } from "next-intl";
import { Link, useRouter } from "@/i18n/navigation";
import { loginAction, resetPasswordAction } from "@/features/customers/actions";
import { Button } from "@/components/ui/button";
import { ErrorState, SuccessBanner } from "@/components/ui/state-feedback";

export function LoginForm({ supabaseReady }: { supabaseReady: boolean }) {
  const t = useTranslations("auth");
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "reset">("login");
  const [showPassword, setShowPassword] = useState(false);
  const [feedback, setFeedback] = useState<{
    ok: boolean;
    message: string;
  } | null>(null);
  const [isPending, startTransition] = useTransition();

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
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
    <div className="mx-auto w-full max-w-md border border-secondary bg-surface p-5 sm:p-8">
      <h1 className="text-xl font-black uppercase tracking-[0.02em] text-ivory sm:text-2xl">
        {t("loginTitle")}
      </h1>
      <p className="mt-1.5 text-xs leading-relaxed text-muted sm:text-sm">
        {t("loginSubtitle")}
      </p>

      {!supabaseReady ? (
        <div className="mt-4 border border-primary/50 bg-primary/10 p-3 font-mono text-[11px] text-ivory">
          {t("supabaseNotConfigured")}
        </div>
      ) : null}

      <form onSubmit={handleSubmit} className="mt-5 space-y-4">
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
            inputMode="email"
            autoCapitalize="none"
            autoCorrect="off"
            required
            autoComplete="email"
            placeholder="nama@email.com"
            className="mt-1.5 min-h-[46px] w-full border border-ivory/25 bg-[#09080A] px-3.5 py-2.5 text-base text-ivory placeholder:text-muted/60 focus:border-neon focus:outline-none focus:ring-1 focus:ring-neon/40 sm:text-sm"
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
            <div className="relative mt-1.5">
              <input
                id="login-password"
                name="password"
                type={showPassword ? "text" : "password"}
                required
                minLength={8}
                autoComplete="current-password"
                placeholder="••••••••"
                className="min-h-[46px] w-full border border-ivory/25 bg-[#09080A] py-2.5 pl-3.5 pr-12 text-base text-ivory placeholder:text-muted/60 focus:border-neon focus:outline-none focus:ring-1 focus:ring-neon/40 sm:text-sm"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                className="absolute right-0 top-0 inline-flex h-full w-11 items-center justify-center text-muted hover:text-ivory cursor-pointer"
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>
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
          className="min-h-[48px] w-full"
        >
          {isPending
            ? "..."
            : mode === "login"
              ? t("loginCta")
              : t("sendResetLink")}
        </Button>
      </form>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-secondary pt-4 text-xs">
        <button
          type="button"
          onClick={() => {
            setMode(mode === "login" ? "reset" : "login");
            setFeedback(null);
          }}
          className="py-1 font-mono text-[11px] text-muted hover:text-neon cursor-pointer"
        >
          {mode === "login" ? t("forgotPassword") : t("backToLogin")}
        </button>

        <Link
          href="/register"
          className="py-1 font-mono text-[11px] font-bold text-neon hover:underline"
        >
          {t("noAccount")}
        </Link>
      </div>

      <p className="mt-4 text-[11px] leading-relaxed text-muted">
        {t("guestNote")}
      </p>
    </div>
  );
}
