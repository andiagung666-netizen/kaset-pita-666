import { SAMPLE_CASSETTES } from "./sample-catalog";
import type { CassetteGrade, ProductCardItem } from "./types";

export type CatalogSort = "newest" | "price_asc" | "price_desc";

export interface CatalogFilterParams {
  q?: string;
  genre?: string;
  category?: string;
  grade?: CassetteGrade;
  country?: string;
  availableOnly?: boolean;
  sort?: CatalogSort;
}

export function filterAndSortCatalog(
  items: ProductCardItem[],
  params: CatalogFilterParams = {}
): ProductCardItem[] {
  const query = params.q?.trim().toLowerCase() ?? "";
  const genre = params.genre?.trim().toLowerCase() ?? "";
  const category = params.category?.trim().toLowerCase() ?? "";
  const country = params.country?.trim().toLowerCase() ?? "";

  const filtered = items.filter((item) => {
    if (query) {
      const haystack = [
        item.albumTitle,
        item.artistName,
        item.sku,
        item.genreLabel,
        item.recordLabel,
        item.countryOfOrigin,
      ]
        .join(" ")
        .toLowerCase();
      if (!haystack.includes(query)) return false;
    }

    if (genre && item.genreSlug.toLowerCase() !== genre) {
      return false;
    }

    if (category) {
      if (category === "indonesian") {
        if (item.countryOfOrigin.toLowerCase() !== "indonesia") return false;
      } else if (category === "international") {
        if (item.countryOfOrigin.toLowerCase() === "indonesia") return false;
      } else if (!item.category.toLowerCase().includes(category)) {
        return false;
      }
    }

    if (params.grade && item.condition.tapeGrade !== params.grade) {
      return false;
    }

    if (country && item.countryOfOrigin.toLowerCase() !== country) {
      return false;
    }

    if (params.availableOnly && item.stockQuantity <= 0) {
      return false;
    }

    return true;
  });

  const sorted = [...filtered];
  if (params.sort === "price_asc") {
    sorted.sort((a, b) => a.sellingPriceIdr - b.sellingPriceIdr);
  } else if (params.sort === "price_desc") {
    sorted.sort((a, b) => b.sellingPriceIdr - a.sellingPriceIdr);
  } else {
    sorted.sort((a, b) => (b.releaseYear ?? 0) - (a.releaseYear ?? 0));
  }

  return sorted;
}

export async function getCatalogProducts(
  params: CatalogFilterParams = {}
): Promise<ProductCardItem[]> {
  // In Phase 2+, when Supabase env vars are configured, this layer queries
  // `products` + `product_images` + `inventory_units` from Supabase.
  return filterAndSortCatalog(SAMPLE_CASSETTES, params);
}

export async function getProductBySlug(
  slug: string
): Promise<ProductCardItem | null> {
  return SAMPLE_CASSETTES.find((item) => item.slug === slug) ?? null;
}

export async function getRelatedProducts(
  product: ProductCardItem,
  limit = 4
): Promise<ProductCardItem[]> {
  return SAMPLE_CASSETTES.filter(
    (item) =>
      item.id !== product.id &&
      (item.genreSlug === product.genreSlug ||
        item.countryOfOrigin === product.countryOfOrigin)
  ).slice(0, limit);
}
