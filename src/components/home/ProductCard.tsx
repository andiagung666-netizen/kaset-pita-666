"use client";

import Image from "next/image";
import { useTranslations } from "next-intl";
import { Eye } from "lucide-react";
import { motion } from "motion/react";
import { Link } from "@/i18n/navigation";
import type { ProductCardItem } from "@/features/catalog/types";
import { useStorefront } from "@/components/providers/storefront-provider";
import { formatCurrency } from "@/lib/currency";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

export function ProductCard({ product }: { product: ProductCardItem }) {
  const t = useTranslations("catalog");
  const { currency, addToCart, isInCart, setInspectedProduct } =
    useStorefront();

  const added = isInCart(product.id);

  return (
    <motion.article
      whileHover={{ y: -3 }}
      transition={{ duration: 0.2 }}
      className="group flex flex-col border border-secondary bg-surface-elevated"
    >
      <Link
        href={`/product/${product.slug}`}
        className="relative block aspect-square w-full overflow-hidden border-b border-secondary bg-black"
      >
        <Image
          src={product.imagePath}
          alt={product.imageAlt}
          fill
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw"
          className="object-cover transition-transform duration-300 group-hover:scale-103"
        />
        <div className="absolute left-2.5 top-2.5 flex flex-wrap gap-1.5">
          <Badge variant="dark">{product.condition.tapeGrade}</Badge>
          <Badge variant="primary">
            {t("unitLeft", { count: product.stockQuantity })}
          </Badge>
        </div>
      </Link>

      <div className="flex flex-1 flex-col justify-between p-4">
        <div>
          <Link href={`/product/${product.slug}`} className="hover:text-neon">
            <h3 className="text-sm font-extrabold uppercase tracking-[0.03em] text-ivory">
              {product.artistName}
            </h3>
            <p className="font-editorial text-sm italic text-ivory/85">
              {product.albumTitle}
            </p>
          </Link>
          <p className="mt-1 font-mono text-[10px] uppercase tracking-[0.06em] text-muted">
            {product.recordLabel}
            {product.releaseYear ? ` · ${product.releaseYear}` : ""}
          </p>

          <div className="mt-3 flex items-center justify-between border-y border-secondary/70 py-1.5 font-mono text-[10px] text-muted">
            <span>
              {t("shell")}:{product.condition.cassetteGrade} · {t("case")}:
              {product.condition.caseGrade}
            </span>
            <button
              type="button"
              onClick={() => setInspectedProduct(product)}
              className="inline-flex items-center gap-1 text-neon hover:underline cursor-pointer"
            >
              <Eye className="h-3 w-3" />
              {t("inspectCondition")}
            </button>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="font-mono text-sm font-bold text-ivory">
              {formatCurrency(product.sellingPriceIdr, currency)}
            </p>
            {currency !== "IDR" ? (
              <p className="font-mono text-[10px] text-muted">
                {formatCurrency(product.sellingPriceIdr, "IDR")}
              </p>
            ) : null}
          </div>

          <Button
            size="sm"
            variant={added ? "outline" : "primary"}
            onClick={() => addToCart(product)}
            className="min-h-[38px] shrink-0"
          >
            {added ? t("addedToCart") : t("addToCart")}
          </Button>
        </div>
      </div>
    </motion.article>
  );
}
