"use client";

import dynamic from "next/dynamic";
import { useTranslations } from "next-intl";
import { ArrowRight } from "lucide-react";
import { motion } from "motion/react";
import { Link } from "@/i18n/navigation";
import { buttonClasses } from "@/components/ui/button";

const RetroCassetteCanvas = dynamic(
  () =>
    import("@/components/three/RetroCassetteCanvas").then(
      (mod) => mod.RetroCassetteCanvas
    ),
  {
    ssr: false,
    loading: () => (
      <div className="flex h-[320px] w-full items-center justify-center bg-black/50 font-mono text-[11px] uppercase tracking-[0.14em] text-muted sm:h-[400px]">
        Loading 3D Tape Deck...
      </div>
    ),
  }
);

export function HeroSection() {
  const t = useTranslations("hero");

  return (
    <section className="relative overflow-hidden border-b border-secondary bg-background retro-grid-bg">
      {/* Subtle burgundy & neon-red ambient glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-24 top-1/2 h-[420px] w-[420px] -translate-y-1/2 rounded-full bg-primary/20 blur-[110px]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-24 top-0 h-[280px] w-[280px] rounded-full bg-neon/10 blur-[100px]"
      />

      <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-6 px-4 py-8 sm:gap-8 sm:px-6 md:py-16 lg:grid-cols-12 lg:gap-10 lg:px-8 lg:py-20">
        {/* Left: Editorial Copy */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, ease: "easeOut" }}
          className="lg:col-span-6"
        >
          <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-neon sm:text-[11px] sm:tracking-[0.18em]">
            {t("eyebrow")}
          </p>

          <h1 className="mt-3 text-3xl font-black uppercase leading-[0.98] tracking-[-0.02em] text-ivory sm:mt-4 sm:text-5xl lg:text-6xl">
            <span className="block">{t("headlineLine1")}</span>
            <span className="block text-primary">{t("headlineLine2")}</span>
          </h1>

          <p className="mt-4 max-w-xl text-sm leading-relaxed text-muted sm:mt-5 sm:text-base">
            {t("supporting")}
          </p>

          <div className="mt-6 flex flex-col gap-3 sm:mt-8 sm:flex-row sm:flex-wrap sm:items-center sm:gap-4">
            <Link
              href="/shop"
              className={buttonClasses({
                variant: "primary",
                size: "lg",
                className: "neon-glow w-full justify-center sm:w-auto",
              })}
            >
              {t("ctaPrimary")}
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/rare-finds"
              className={buttonClasses({
                variant: "outline",
                size: "lg",
                className: "w-full justify-center sm:w-auto",
              })}
            >
              {t("ctaSecondary")}
            </Link>
          </div>
        </motion.div>

        {/* Right: Interactive 3D Cassette Centerpiece */}
        <motion.div
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.55, ease: "easeOut" }}
          className="relative lg:col-span-6"
        >
          <div className="border border-secondary bg-surface/70 p-2 backdrop-blur-xs">
            <RetroCassetteCanvas />
            <div className="flex items-center justify-between border-t border-secondary px-3 py-2 font-mono text-[10px] uppercase tracking-[0.12em] text-muted">
              <span>KP-666 // 3D INTERACTIVE TAPE</span>
              <span className="text-neon">DRAG TO ROTATE</span>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
