import { notFound } from "next/navigation";
import { setRequestLocale } from "next-intl/server";
import { getPublicEnv } from "@/lib/env";
import { buildProductJsonLd } from "@/lib/seo/structured-data";
import {
  getProductBySlug,
  getRelatedProducts,
} from "@/features/catalog/queries";
import { ProductDetailView } from "@/components/products/ProductDetailView";
import { ProductCard } from "@/components/home/ProductCard";

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  setRequestLocale(locale);

  const product = await getProductBySlug(slug);
  if (!product) {
    notFound();
  }

  const related = await getRelatedProducts(product, 4);
  const { NEXT_PUBLIC_SITE_URL } = getPublicEnv();
  const jsonLd = buildProductJsonLd(product, NEXT_PUBLIC_SITE_URL, locale);

  const safeJsonLd = JSON.stringify(jsonLd)
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026");

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: safeJsonLd }}
      />
      <ProductDetailView product={product} />
      {related.length > 0 ? (
        <section className="border-t border-secondary bg-surface py-12">
          <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
            <h2 className="text-lg font-extrabold uppercase tracking-[0.06em] text-ivory">
              Related Cassettes
            </h2>
            <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {related.map((item) => (
                <ProductCard key={item.id} product={item} />
              ))}
            </div>
          </div>
        </section>
      ) : null}
    </>
  );
}
