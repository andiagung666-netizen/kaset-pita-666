"use client";

import dynamic from "next/dynamic";
import { useMessages, useTranslations } from "next-intl";
import { ArrowRight } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { buttonClasses } from "@/components/ui/button";

const FuturisticPlayerCanvas = dynamic(
  () =>
    import("@/components/three/FuturisticPlayerCanvas").then(
      (mod) => mod.FuturisticPlayerCanvas
    ),
  { ssr: false }
);

interface EditorialArticlePreview {
  slug: string;
  tag: string;
  title: string;
  excerpt: string;
}

export function ListeningRoomSection() {
  const t = useTranslations("editorial");
  const messages = useMessages() as {
    editorial?: { articles?: EditorialArticlePreview[] };
  };
  const articles = messages.editorial?.articles ?? [];

  return (
    <section className="border-b border-secondary bg-background py-14 sm:py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 items-center gap-8 border border-secondary bg-surface p-6 sm:p-8 lg:grid-cols-12">
          {/* Left: Futuristic Cassette Player 3D Deck */}
          <div className="lg:col-span-6">
            <div className="border border-secondary bg-background/80 p-2">
              <FuturisticPlayerCanvas />
              <div className="flex items-center justify-between border-t border-secondary px-3 py-2 font-mono text-[10px] uppercase tracking-[0.12em] text-muted">
                <span>DECK-666 // ANALOG TRANSPORT</span>
                <span className="text-neon">REELS ACTIVE</span>
              </div>
            </div>
          </div>

          {/* Right: Editorial Teaser */}
          <div className="lg:col-span-6 lg:pl-4">
            <p className="font-mono text-xs font-bold uppercase tracking-[0.16em] text-neon">
              {t("eyebrow")}
            </p>
            <h2 className="mt-2 text-2xl font-black uppercase tracking-[-0.01em] text-ivory sm:text-3xl">
              {t("title")}
            </h2>
            <p className="mt-4 text-sm leading-relaxed text-muted sm:text-base">
              {t("description")}
            </p>
            <div className="mt-6">
              <Link
                href="/editorial"
                className={buttonClasses({ variant: "primary", size: "md" })}
              >
                {t("cta")}
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </div>

        {/* 3 Editorial Article Previews */}
        <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-3">
          {articles.map((article) => (
            <Link
              key={article.slug}
              href={`/editorial?article=${article.slug}`}
              className="group border border-secondary bg-surface-elevated p-5 transition-colors hover:border-primary"
            >
              <span className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-neon">
                {article.tag}
              </span>
              <h3 className="mt-2 text-sm font-bold leading-snug text-ivory group-hover:text-neon">
                {article.title}
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-muted">
                {article.excerpt}
              </p>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
