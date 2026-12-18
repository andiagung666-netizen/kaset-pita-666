"use client";

import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import { X } from "lucide-react";
import { useStorefront } from "@/components/providers/storefront-provider";
import { formatCurrency } from "@/lib/currency";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ConditionAudioPlayer } from "@/components/products/ConditionAudioPlayer";

export function ConditionModal() {
  const t = useTranslations("catalog");
  const tNav = useTranslations("nav");
  const locale = useLocale();
  const {
    inspectedProduct,
    setInspectedProduct,
    currency,
    addToCart,
    isInCart,
  } = useStorefront();

  if (!inspectedProduct) return null;

  const { condition } = inspectedProduct;
  const playbackNotes =
    locale === "id"
      ? condition.playbackTestNotesId
      : condition.playbackTestNotesEn;
  const defectNotes =
    locale === "id" ? condition.physicalDefectsId : condition.physicalDefectsEn;

  const firstTrack = inspectedProduct.tracks?.[0];
  const sampleAudioUrl =
    inspectedProduct.previewAudioUrl ?? firstTrack?.previewAudioUrl;
  const sampleTrackTitle = firstTrack
    ? `Side ${firstTrack.side} #${firstTrack.trackNumber} — ${firstTrack.title}`
    : `${inspectedProduct.artistName} — ${inspectedProduct.albumTitle}`;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`${inspectedProduct.artistName} - ${inspectedProduct.albumTitle}`}
    >
      <div
        className="fixed inset-0 bg-black/80 backdrop-blur-xs"
        onClick={() => setInspectedProduct(null)}
      />
      <div className="relative z-10 grid w-full max-w-2xl grid-cols-1 gap-6 border border-secondary bg-surface p-6 text-ivory shadow-2xl sm:grid-cols-2">
        <button
          type="button"
          onClick={() => setInspectedProduct(null)}
          aria-label={tNav("close")}
          className="absolute right-4 top-4 p-1 text-muted hover:text-ivory cursor-pointer"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="relative aspect-square w-full border border-secondary bg-black">
          <Image
            src={inspectedProduct.imagePath}
            alt={inspectedProduct.imageAlt}
            fill
            sizes="(max-width: 640px) 100vw, 300px"
            className="object-cover"
          />
        </div>

        <div className="flex flex-col justify-between space-y-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="primary">{inspectedProduct.genreLabel}</Badge>
              <Badge variant="outline">{inspectedProduct.sku}</Badge>
            </div>
            <h3 className="mt-3 text-lg font-extrabold uppercase tracking-[0.04em]">
              {inspectedProduct.artistName}
            </h3>
            <p className="font-editorial text-base italic text-ivory/90">
              {inspectedProduct.albumTitle}
            </p>
            <p className="mt-1 font-mono text-[11px] text-muted">
              {inspectedProduct.recordLabel} · {inspectedProduct.countryOfOrigin}{" "}
              {inspectedProduct.releaseYear
                ? `(${inspectedProduct.releaseYear})`
                : ""}
            </p>

            {/* 4-Component Condition Table */}
            <div className="mt-4 grid grid-cols-2 gap-2 border border-secondary bg-background/70 p-3 font-mono text-xs">
              <div>
                <span className="text-muted">{t("shell")}:</span>{" "}
                <strong className="text-ivory">{condition.cassetteGrade}</strong>
              </div>
              <div>
                <span className="text-muted">{t("tape")}:</span>{" "}
                <strong className="text-ivory">{condition.tapeGrade}</strong>
              </div>
              <div>
                <span className="text-muted">{t("jcard")}:</span>{" "}
                <strong className="text-ivory">{condition.jcardGrade}</strong>
              </div>
              <div>
                <span className="text-muted">{t("case")}:</span>{" "}
                <strong className="text-ivory">{condition.caseGrade}</strong>
              </div>
            </div>

            <div className="mt-3 space-y-1.5 text-xs">
              <p>
                <span className="font-mono text-[11px] uppercase text-neon">
                  {t("playback")}:{" "}
                  {t(`playbackStatus.${condition.playbackTestStatus}`)}
                </span>
              </p>
              <p className="text-muted">{playbackNotes}</p>
              <p className="text-muted">
                <strong className="text-ivory">{t("defects")}:</strong>{" "}
                {defectNotes}
              </p>
            </div>

            <div className="mt-4">
              <ConditionAudioPlayer
                trackTitle={sampleTrackTitle}
                previewAudioUrl={sampleAudioUrl}
                locale={locale}
              />
            </div>
          </div>

          <div className="border-t border-secondary pt-4">
            <div className="mb-3 flex items-baseline justify-between">
              <span className="font-mono text-lg font-bold text-ivory">
                {formatCurrency(inspectedProduct.sellingPriceIdr, currency)}
              </span>
              <span className="font-mono text-[11px] text-muted">
                {t("unitLeft", { count: inspectedProduct.stockQuantity })}
              </span>
            </div>
            <Button
              variant="primary"
              size="lg"
              className="w-full"
              onClick={() => {
                addToCart(inspectedProduct);
                setInspectedProduct(null);
              }}
            >
              {isInCart(inspectedProduct.id)
                ? t("addedToCart")
                : t("addToCart")}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
