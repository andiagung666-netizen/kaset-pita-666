"use client";

import Image from "next/image";
import { useTranslations } from "next-intl";
import { Trash2, X } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { useStorefront } from "@/components/providers/storefront-provider";
import { formatCurrency } from "@/lib/currency";
import { buttonClasses } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/state-feedback";

export function CartDrawer() {
  const t = useTranslations("cart");
  const tNav = useTranslations("nav");
  const {
    isCartOpen,
    setIsCartOpen,
    cartItems,
    removeFromCart,
    subtotalIdr,
    currency,
  } = useStorefront();

  if (!isCartOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label={t("title")}
    >
      <div
        className="fixed inset-0 bg-black/75 backdrop-blur-xs"
        onClick={() => setIsCartOpen(false)}
      />
      <div className="relative z-10 flex h-full w-full max-w-md flex-col border-l border-secondary bg-surface p-6 text-ivory shadow-2xl">
        <div className="flex items-center justify-between border-b border-secondary pb-4">
          <h2 className="font-mono text-sm font-bold uppercase tracking-[0.12em]">
            {t("title")} ({cartItems.length})
          </h2>
          <button
            type="button"
            onClick={() => setIsCartOpen(false)}
            aria-label={tNav("close")}
            className="p-1 text-muted hover:text-ivory cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto py-5">
          {cartItems.length === 0 ? (
            <EmptyState
              title={t("emptyTitle")}
              description={t("emptyDescription")}
            />
          ) : (
            <ul className="space-y-4">
              {cartItems.map(({ product, quantity }) => (
                <li
                  key={product.id}
                  className="flex gap-4 border border-secondary bg-surface-elevated p-3"
                >
                  <div className="relative h-20 w-20 shrink-0 border border-secondary bg-black">
                    <Image
                      src={product.imagePath}
                      alt={product.imageAlt}
                      fill
                      sizes="80px"
                      className="object-cover"
                    />
                  </div>
                  <div className="flex flex-1 flex-col justify-between">
                    <div>
                      <p className="text-xs font-bold uppercase tracking-[0.04em] text-ivory">
                        {product.artistName}
                      </p>
                      <p className="font-editorial text-sm italic text-muted">
                        {product.albumTitle}
                      </p>
                      <p className="mt-1 font-mono text-[10px] text-muted">
                        SKU: {product.sku} · Qty: {quantity}
                      </p>
                    </div>
                    <div className="mt-2 flex items-center justify-between">
                      <span className="font-mono text-xs font-bold text-ivory">
                        {formatCurrency(product.sellingPriceIdr, currency)}
                      </span>
                      <button
                        type="button"
                        onClick={() => removeFromCart(product.id)}
                        className="inline-flex items-center gap-1 font-mono text-[10px] uppercase text-muted hover:text-neon cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        {t("remove")}
                      </button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>

        {cartItems.length > 0 ? (
          <div className="space-y-4 border-t border-secondary pt-4">
            <div className="flex items-baseline justify-between">
              <span className="font-mono text-xs uppercase tracking-[0.08em] text-muted">
                {t("subtotal")}
              </span>
              <div className="text-right">
                <p className="font-mono text-base font-bold text-ivory">
                  {formatCurrency(subtotalIdr, currency)}
                </p>
                {currency !== "IDR" ? (
                  <p className="font-mono text-[10px] text-muted">
                    {formatCurrency(subtotalIdr, "IDR")}
                  </p>
                ) : null}
              </div>
            </div>

            <div className="space-y-1 border border-secondary bg-background/60 p-3 text-[11px] text-muted">
              <p>{t("shippingNote")}</p>
              <p>{t("reservationNote")}</p>
            </div>

            <Link
              href="/checkout"
              onClick={() => setIsCartOpen(false)}
              className={buttonClasses({
                variant: "primary",
                size: "lg",
                className: "w-full",
              })}
            >
              {t("checkoutPreview")}
            </Link>
            <p className="text-center font-mono text-[10px] text-muted">
              {t("phaseNotice")}
            </p>
          </div>
        ) : null}
      </div>
    </div>
  );
}
