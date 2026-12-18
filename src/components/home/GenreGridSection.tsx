"use client";

import { useState } from "react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { ArrowRight, Disc3 } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { INITIAL_GENRES } from "@/config/store";

export function GenreGridSection() {
  const t = useTranslations("genres");
  const [showAll, setShowAll] = useState(false);

  const visibleGenres = showAll ? INITIAL_GENRES : INITIAL_GENRES.slice(0, 6);

  return (
    <section className="border-b border-secondary bg-surface py-12 sm:py-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h2 className="text-lg font-extrabold uppercase tracking-[0.06em] text-ivory sm:text-xl">
            {t("title")}
          </h2>
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => setShowAll((prev) => !prev)}
              className="font-mono text-[11px] font-semibold uppercase tracking-[0.1em] text-muted underline-offset-4 hover:text-ivory hover:underline cursor-pointer"
            >
              {showAll ? t("showLess") : t("showAll")}
            </button>
            <Link
              href="/genres"
              className="inline-flex items-center gap-1.5 font-mono text-xs font-bold uppercase tracking-[0.1em] text-neon hover:underline"
            >
              {t("viewAll")}
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>

        <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {visibleGenres.map((genre) => (
            <Link
              key={genre.slug}
              href={`/genres?genre=${genre.slug}`}
              className="group relative aspect-[4/3] overflow-hidden border border-secondary bg-surface-elevated"
            >
              {genre.image ? (
                <Image
                  src={genre.image}
                  alt={genre.label}
                  fill
                  sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 16vw"
                  className="object-cover transition-transform duration-300 group-hover:scale-105"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-surface-elevated via-background to-primary/20">
                  <Disc3 className="h-8 w-8 text-primary/60 transition-transform duration-300 group-hover:rotate-45 group-hover:text-neon" />
                </div>
              )}
              <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/35 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 p-3">
                <span className="block font-mono text-xs font-bold uppercase tracking-[0.12em] text-ivory group-hover:text-neon">
                  {genre.label}
                </span>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
