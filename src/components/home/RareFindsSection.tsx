import { ArrowRight } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import type { ProductCardItem } from "@/features/catalog/types";
import { ProductCard } from "./ProductCard";

export async function RareFindsSection({
  products,
}: {
  products: ProductCardItem[];
}) {
  const t = await getTranslations("catalog");

  return (
    <section className="border-b border-secondary bg-surface py-12 sm:py-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h2 className="text-lg font-extrabold uppercase tracking-[0.06em] text-ivory sm:text-xl">
            {t("rareFindsTitle")}
          </h2>
          <Link
            href="/rare-finds"
            className="inline-flex items-center gap-1.5 font-mono text-xs font-bold uppercase tracking-[0.1em] text-neon hover:underline"
          >
            {t("rareFindsCta")}
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="mt-6 grid grid-cols-1 gap-5 md:grid-cols-3">
          {products.slice(0, 3).map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      </div>
    </section>
  );
}
