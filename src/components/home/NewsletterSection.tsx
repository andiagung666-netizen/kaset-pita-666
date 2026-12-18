"use client";

import { useState, type FormEvent } from "react";
import { useTranslations } from "next-intl";
import { ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ErrorState, SuccessBanner } from "@/components/ui/state-feedback";

export function NewsletterSection() {
  const t = useTranslations("newsletter");
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "success" | "error">("idle");

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const valid = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
    if (!valid) {
      setStatus("error");
      return;
    }
    setStatus("success");
    setEmail("");
  };

  return (
    <section className="bg-background py-12 sm:py-14">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 items-center gap-6 border border-secondary bg-surface p-6 sm:p-8 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <h2 className="text-lg font-black uppercase tracking-[0.06em] text-ivory sm:text-xl">
              {t("title")}
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-muted sm:text-sm">
              {t("description")}
            </p>
          </div>

          <div className="lg:col-span-7">
            <form
              onSubmit={handleSubmit}
              noValidate
              className="flex flex-col gap-3 sm:flex-row"
            >
              <label htmlFor="newsletter-email" className="sr-only">
                {t("placeholder")}
              </label>
              <input
                id="newsletter-email"
                type="email"
                required
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (status !== "idle") setStatus("idle");
                }}
                placeholder={t("placeholder")}
                className="flex-1 border border-secondary bg-background px-4 py-3 text-sm text-ivory placeholder:text-muted focus:border-primary focus:outline-none"
              />
              <Button type="submit" variant="primary" size="lg">
                {t("cta")}
                <ArrowRight className="h-4 w-4" />
              </Button>
            </form>

            {status === "success" ? (
              <SuccessBanner message={t("success")} className="mt-3" />
            ) : null}
            {status === "error" ? (
              <ErrorState
                title="Email"
                description={t("invalidEmail")}
                className="mt-3"
              />
            ) : null}
          </div>
        </div>
      </div>
    </section>
  );
}
