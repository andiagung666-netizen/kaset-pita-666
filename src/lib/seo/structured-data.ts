import type { ProductCardItem } from "@/features/catalog/types";

export function buildProductJsonLd(
  product: ProductCardItem,
  siteUrl: string,
  locale: string
) {
  const url = `${siteUrl}/${locale}/product/${product.slug}`;
  return {
    "@context": "https://schema.org",
    "@type": "Product",
    name: `${product.artistName} — ${product.albumTitle}`,
    sku: product.sku,
    image: [`${siteUrl}${product.imagePath}`],
    brand: {
      "@type": "MusicGroup",
      name: product.artistName,
    },
    description: `Secondhand audio cassette (${product.genreLabel}). Tape Grade: ${product.condition.tapeGrade}, Shell: ${product.condition.cassetteGrade}, J-Card: ${product.condition.jcardGrade}, Case: ${product.condition.caseGrade}.`,
    offers: {
      "@type": "Offer",
      url,
      priceCurrency: "IDR",
      price: product.sellingPriceIdr,
      itemCondition: "https://schema.org/UsedCondition",
      availability:
        product.stockQuantity > 0
          ? "https://schema.org/InStock"
          : "https://schema.org/OutOfStock",
      seller: {
        "@type": "Organization",
        name: "Kaset Pita 666",
      },
    },
  };
}
