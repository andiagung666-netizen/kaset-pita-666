"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { Search, X } from "lucide-react";
import { SAMPLE_CASSETTES } from "@/features/catalog/sample-catalog";
import { useStorefront } from "@/components/providers/storefront-provider";
import { formatCurrency } from "@/lib/currency";
import { Button } from "@/components/ui/button";

export function SearchDrawer() {
  const t = useTranslations("search");
  const tNav = useTranslations("nav");
  const tCat = useTranslations("catalog");
  const { isSearchOpen, setIsSearchOpen, currency, addToCart, isInCart } =
    useStorefront();
  const [query, setQuery] = useState("");

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return SAMPLE_CASSETTES.slice(0, 4);
    return SAMPLE_CASSETTES.filter(
      (item) =>
        item.albumTitle.toLowerCase().includes(q) ||
        item.artistName.toLowerCase().includes(q) ||
        item.sku.toLowerCase().includes(q) ||
        item.genreLabel.toLowerCase().includes(q) ||
        item.recordLabel.toLowerCase().includes(q)
    );
  }, [query]);

  if (!isSearchOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-16 sm:pt-24"
      role="dialog"
      aria-modal="true"
      aria-label={t("title")}
    >
      <div
        className="fixed inset-0 bg-black/80 backdrop-blur-xs"
        onClick={() => setIsSearchOpen(false)}
      />
      <div className="relative z-10 mx-4 w-full max-w-2xl border border-secondary bg-surface p-6 text-ivory shadow-2xl">
        <div className="flex items-center justify-between border-b border-secondary pb-3">
          <h2 className="font-mono text-xs font-bold uppercase tracking-[0.12em]">
            {t("title")}
          </h2>
          <button
            type="button"
            onClick={() => setIsSearchOpen(false)}
            aria-label={tNav("close")}
            className="p-1 text-muted hover:text-ivory cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="relative mt-4">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <input
            type="search"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t("placeholder")}
            className="w-full border border-secondary bg-background py-3 pl-10 pr-4 text-sm text-ivory placeholder:text-muted focus:border-primary focus:outline-none"
          />
        </div>

        <p className="mt-3 font-mono text-[11px] text-muted">
          {t("resultsCount", { count: results.length })}
        </p>

        <div className="mt-3 max-h-80 space-y-2 overflow-y-auto">
          {results.length === 0 ? (
            <p className="py-8 text-center text-sm text-muted">
              {t("noResults")}
            </p>
          ) : (
            results.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between gap-3 border border-secondary bg-surface-elevated p-2.5"
              >
                <div className="flex items-center gap-3">
                  <div className="relative h-12 w-12 shrink-0 border border-secondary bg-black">
                    <Image
                      src={item.imagePath}
                      alt={item.imageAlt}
                      fill
                      sizes="48px"
                      className="object-cover"
                    />
                  </div>
                  <div>
                    <p className="text-xs font-bold uppercase text-ivory">
                      {item.artistName} —{" "}
                      <span className="font-editorial font-normal italic">
                        {item.albumTitle}
                      </span>
                    </p>
                    <p className="font-mono text-[10px] text-muted">
                      {item.sku} · {item.genreLabel} · Tape{" "}
                      {item.condition.tapeGrade}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-mono text-xs font-bold text-ivory">
                    {formatCurrency(item.sellingPriceIdr, currency)}
                  </span>
                  <Button
                    size="sm"
                    variant={isInCart(item.id) ? "outline" : "primary"}
                    onClick={() => {
                      addToCart(item);
                      setIsSearchOpen(false);
                    }}
                  >
                    {isInCart(item.id)
                      ? tCat("addedToCart")
                      : tCat("addToCart")}
                  </Button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
