import { ArrowRight } from "lucide-react";
import { Link } from "@/i18n/navigation";
import type { ProductCardItem } from "@/features/catalog/types";
import { ProductCard } from "./ProductCard";

export function ProductShowcaseSection({
  title,
  ctaLabel,
  ctaHref,
  products,
  bannerNote,
}: {
  title: string;
  ctaLabel: string;
  ctaHref: string;
  products: ProductCardItem[];
  bannerNote?: string;
}) {
  return (
    <section className="border-b border-secondary bg-background py-12 sm:py-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h2 className="text-lg font-extrabold uppercase tracking-[0.06em] text-ivory sm:text-xl">
            {title}
          </h2>
          <Link
            href={ctaHref}
            className="inline-flex items-center gap-1.5 font-mono text-xs font-bold uppercase tracking-[0.1em] text-neon hover:underline"
          >
            {ctaLabel}
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {bannerNote ? (
          <p className="mt-2 font-mono text-[11px] text-muted">{bannerNote}</p>
        ) : null}

        <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {products.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </div>
    </section>
  );
}
