"use client";

import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import { ArrowLeft, Disc3, Globe, ShieldCheck, ShoppingBag } from "lucide-react";
import { Link, useRouter } from "@/i18n/navigation";
import type { ProductCardItem } from "@/features/catalog/types";
import { useStorefront } from "@/components/providers/storefront-provider";
import { formatCurrency } from "@/lib/currency";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export function ProductDetailView({ product }: { product: ProductCardItem }) {
  const t = useTranslations("catalog");
  const tPages = useTranslations("pages");
  const locale = useLocale();
  const router = useRouter();
  const { currency, addToCart, isInCart } = useStorefront();

  const added = isInCart(product.id);
  const { condition } = product;
  const playbackNotes =
    locale === "id"
      ? condition.playbackTestNotesId
      : condition.playbackTestNotesEn;
  const defectNotes =
    locale === "id" ? condition.physicalDefectsId : condition.physicalDefectsEn;

  const handleBuyNow = () => {
    if (!added) {
      addToCart(product);
    }
    router.push("/checkout");
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
      <Link
        href="/shop"
        className="inline-flex items-center gap-2 font-mono text-xs uppercase tracking-[0.1em] text-muted hover:text-ivory"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        {tPages("backHome")}
      </Link>

      <div className="mt-6 grid grid-cols-1 gap-10 lg:grid-cols-12">
        {/* Left: Product Gallery */}
        <div className="lg:col-span-6">
          <div className="relative aspect-square w-full border border-secondary bg-black">
            <Image
              src={product.imagePath}
              alt={product.imageAlt}
              fill
              priority
              sizes="(max-width: 1024px) 100vw, 50vw"
              className="object-cover"
            />
          </div>
          <p className="mt-2 font-mono text-[10px] uppercase tracking-[0.1em] text-muted">
            SKU: {product.sku} · {product.category}
          </p>
        </div>

        {/* Right: Metadata, 4-Part Condition & Purchase */}
        <div className="space-y-6 lg:col-span-6">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="primary">{product.genreLabel}</Badge>
              <Badge variant="dark">
                {t("unitLeft", { count: product.stockQuantity })}
              </Badge>
            </div>

            <h1 className="mt-4 text-3xl font-black uppercase tracking-[-0.01em] text-ivory sm:text-4xl">
              {product.artistName}
            </h1>
            <p className="mt-1 font-editorial text-2xl italic text-ivory/90">
              {product.albumTitle}
            </p>
            <p className="mt-2 font-mono text-xs text-muted">
              {product.recordLabel} · {product.countryOfOrigin}
              {product.releaseYear ? ` (${product.releaseYear})` : ""}
            </p>
          </div>

          <div className="border-y border-secondary py-4">
            <p className="font-mono text-2xl font-bold text-ivory">
              {formatCurrency(product.sellingPriceIdr, currency)}
            </p>
            {currency !== "IDR" ? (
              <p className="mt-1 font-mono text-xs text-muted">
                {t("basePriceNote", {
                  idrPrice: formatCurrency(product.sellingPriceIdr, "IDR"),
                })}
              </p>
            ) : null}
          </div>

          {/* 4-Part Condition Grading */}
          <div className="space-y-3 border border-secondary bg-surface p-4">
            <h2 className="font-mono text-xs font-bold uppercase tracking-[0.12em] text-ivory">
              {t("inspectCondition")}
            </h2>
            <div className="grid grid-cols-2 gap-2.5 font-mono text-xs sm:grid-cols-4">
              <div className="border border-secondary bg-background p-2.5">
                <span className="block text-[10px] text-muted">
                  {t("shell")}
                </span>
                <strong className="text-sm text-ivory">
                  {condition.cassetteGrade}
                </strong>
              </div>
              <div className="border border-secondary bg-background p-2.5">
                <span className="block text-[10px] text-muted">
                  {t("tape")}
                </span>
                <strong className="text-sm text-ivory">
                  {condition.tapeGrade}
                </strong>
              </div>
              <div className="border border-secondary bg-background p-2.5">
                <span className="block text-[10px] text-muted">
                  {t("jcard")}
                </span>
                <strong className="text-sm text-ivory">
                  {condition.jcardGrade}
                </strong>
              </div>
              <div className="border border-secondary bg-background p-2.5">
                <span className="block text-[10px] text-muted">
                  {t("case")}
                </span>
                <strong className="text-sm text-ivory">
                  {condition.caseGrade}
                </strong>
              </div>
            </div>

            <div className="space-y-1.5 pt-2 text-xs">
              <p className="font-mono text-[11px] font-semibold uppercase text-neon">
                {t("playback")}:{" "}
                {t(`playbackStatus.${condition.playbackTestStatus}`)}
              </p>
              <p className="text-muted">{playbackNotes}</p>
              <p className="text-muted">
                <strong className="text-ivory">{t("defects")}:</strong>{" "}
                {defectNotes}
              </p>
            </div>
          </div>

          {/* Purchase Actions */}
          <div className="flex flex-col gap-3 sm:flex-row">
            <Button
              variant={added ? "outline" : "primary"}
              size="lg"
              className="flex-1"
              onClick={() => addToCart(product)}
            >
              <ShoppingBag className="h-4 w-4" />
              {added ? t("addedToCart") : t("addToCart")}
            </Button>
            <Button
              variant="outline"
              size="lg"
              className="flex-1"
              onClick={handleBuyNow}
            >
              Buy Now
            </Button>
          </div>

          {/* Shipping & Customs Transparency */}
          <div className="space-y-2 border border-secondary bg-surface-elevated p-4 text-xs text-muted">
            <div className="flex items-center gap-2 font-mono text-[11px] font-semibold uppercase text-ivory">
              <Globe className="h-4 w-4 text-neon" />
              <span>Indonesia & International Shipping</span>
            </div>
            <p>
              Import duties, customs fees, and local taxes may apply for
              international destinations and are the buyer&apos;s responsibility.
            </p>
            <div className="flex items-center gap-2 pt-1 font-mono text-[11px] text-ivory/80">
              <ShieldCheck className="h-4 w-4 text-primary" />
              <span>15-minute stock reservation during checkout</span>
            </div>
          </div>

          {/* Album Tracklist (Side A / Side B) */}
          {product.tracks && product.tracks.length > 0 ? (
            <div className="border border-secondary bg-surface p-4">
              <div className="flex items-center gap-2 border-b border-secondary pb-2.5 font-mono text-xs font-bold uppercase tracking-[0.12em] text-ivory">
                <Disc3 className="h-4 w-4 text-neon" />
                <span>Tracklist (Side A / Side B)</span>
              </div>
              <div className="mt-4 grid grid-cols-1 gap-5 sm:grid-cols-2">
                {(["A", "B"] as const).map((side) => {
                  const sideTracks = product.tracks!.filter(
                    (tr) => tr.side === side
                  );
                  if (sideTracks.length === 0) return null;
                  return (
                    <div key={side}>
                      <p className="mb-2 font-mono text-[11px] font-bold uppercase tracking-[0.12em] text-neon">
                        Side {side}
                      </p>
                      <ol className="space-y-1.5 text-xs">
                        {sideTracks.map((tr) => (
                          <li
                            key={`${tr.side}-${tr.trackNumber}`}
                            className="flex flex-col gap-1 border-b border-secondary/50 pb-1.5"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-ivory">
                                <span className="mr-2 font-mono text-[10px] text-muted">
                                  {String(tr.trackNumber).padStart(2, "0")}.
                                </span>
                                {tr.title}
                              </span>
                              {tr.duration ? (
                                <span className="font-mono text-[10px] text-muted">
                                  {tr.duration}
                                </span>
                              ) : null}
                            </div>
                            {tr.previewAudioUrl ? (
                              <audio
                                controls
                                preload="none"
                                src={tr.previewAudioUrl}
                                className="h-7 w-full"
                              />
                            ) : null}
                          </li>
                        ))}
                      </ol>
                    </div>
                  );
                })}
              </div>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
