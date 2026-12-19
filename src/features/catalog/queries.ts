import { createClient } from "@supabase/supabase-js";
import { getPublicEnv, isSupabaseConfigured } from "@/lib/env";
import { SAMPLE_CASSETTES } from "./sample-catalog";
import type {
  CassetteGrade,
  PlaybackTestStatus,
  ProductCardItem,
  ProductTrack,
} from "./types";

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

interface SupabaseProductRow {
  id: string;
  sku: string;
  slug: string;
  album_title: string;
  artist_name: string;
  release_year: number | null;
  record_label: string | null;
  country_of_origin: string;
  cassette_grade: CassetteGrade;
  tape_grade: CassetteGrade;
  jcard_grade: CassetteGrade;
  case_grade: CassetteGrade;
  playback_test_status: PlaybackTestStatus;
  playback_test_notes_id: string | null;
  playback_test_notes_en: string | null;
  physical_defects_id: string | null;
  physical_defects_en: string | null;
  selling_price_idr: number;
  compare_at_price_idr: number | null;
  is_featured: boolean;
  is_new_arrival: boolean;
  is_rare_find: boolean;
  product_images?: Array<{
    image_url: string;
    alt_text: string;
    is_primary: boolean;
    sort_order: number;
  }>;
  product_genres?: Array<{
    genres: { slug: string; name: string } | null;
  }>;
  inventory_units?: Array<{
    status: string;
  }>;
  product_tracks?: Array<{
    side: "A" | "B";
    track_number: number;
    title: string;
    duration: string | null;
    preview_audio_url: string | null;
    sort_order: number;
  }>;
}

async function fetchLiveSupabaseProducts(): Promise<ProductCardItem[]> {
  if (!isSupabaseConfigured()) return [];

  try {
    const { NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY } =
      getPublicEnv();
    const client = createClient(
      NEXT_PUBLIC_SUPABASE_URL,
      NEXT_PUBLIC_SUPABASE_ANON_KEY,
      { auth: { persistSession: false, autoRefreshToken: false } }
    );

    const { data, error } = await client
      .from("products")
      .select(
        `
        id, sku, slug, album_title, artist_name, release_year, record_label,
        country_of_origin, cassette_grade, tape_grade, jcard_grade, case_grade,
        playback_test_status, playback_test_notes_id, playback_test_notes_en,
        physical_defects_id, physical_defects_en, selling_price_idr,
        compare_at_price_idr, is_featured, is_new_arrival, is_rare_find,
        product_images ( image_url, alt_text, is_primary, sort_order ),
        product_genres ( genres ( slug, name ) ),
        inventory_units ( status ),
        product_tracks ( side, track_number, title, duration, preview_audio_url, sort_order )
      `
      )
      .eq("publication_status", "published")
      .order("created_at", { ascending: false });

    if (error || !data) return [];

    return (data as unknown as SupabaseProductRow[]).map((row) => {
      const images = [...(row.product_images ?? [])].sort((a, b) => {
        if (a.is_primary !== b.is_primary) return a.is_primary ? -1 : 1;
        return a.sort_order - b.sort_order;
      });
      const primaryImage = images[0];
      const firstGenre = row.product_genres?.[0]?.genres;
      const availableUnits = (row.inventory_units ?? []).filter(
        (u) => u.status === "available"
      ).length;
      const tracks: ProductTrack[] = [...(row.product_tracks ?? [])]
        .sort((a, b) => a.sort_order - b.sort_order)
        .map((tr) => ({
          side: tr.side,
          trackNumber: tr.track_number,
          title: tr.title,
          duration: tr.duration ?? undefined,
          previewAudioUrl: tr.preview_audio_url ?? undefined,
        }));
      const audioFromTrack = tracks.find((t) => t.previewAudioUrl)?.previewAudioUrl;

      return {
        id: row.id,
        sku: row.sku,
        slug: row.slug,
        albumTitle: row.album_title,
        artistName: row.artist_name,
        genreSlug: firstGenre?.slug ?? "rock",
        genreLabel: firstGenre?.name ?? "Rock",
        category:
          row.country_of_origin.toLowerCase() === "indonesia"
            ? "Indonesian Cassette"
            : "International Collection",
        releaseYear: row.release_year,
        recordLabel: row.record_label || "Archive Pressing",
        countryOfOrigin: row.country_of_origin || "Indonesia",
        sellingPriceIdr: Number(row.selling_price_idr),
        compareAtPriceIdr: row.compare_at_price_idr
          ? Number(row.compare_at_price_idr)
          : undefined,
        stockQuantity: availableUnits > 0 ? availableUnits : 1,
        isFeatured: row.is_featured,
        isNewArrival: row.is_new_arrival,
        isRareFind: row.is_rare_find,
        imagePath: primaryImage?.image_url ?? "/images/brand/kaset-pita-666-logo.jpg",
        imageAlt:
          primaryImage?.alt_text ??
          `${row.artist_name} — ${row.album_title} cassette`,
        previewAudioUrl: audioFromTrack,
        condition: {
          cassetteGrade: row.cassette_grade,
          tapeGrade: row.tape_grade,
          jcardGrade: row.jcard_grade,
          caseGrade: row.case_grade,
          playbackTestStatus: row.playback_test_status,
          playbackTestNotesId:
            row.playback_test_notes_id || row.playback_test_notes_en || "",
          playbackTestNotesEn:
            row.playback_test_notes_en || row.playback_test_notes_id || "",
          physicalDefectsId:
            row.physical_defects_id || row.physical_defects_en || "",
          physicalDefectsEn:
            row.physical_defects_en || row.physical_defects_id || "",
        },
        tracks: tracks.length > 0 ? tracks : undefined,
      };
    });
  } catch {
    return [];
  }
}

async function getMergedCatalog(): Promise<ProductCardItem[]> {
  const liveProducts = await fetchLiveSupabaseProducts();
  if (liveProducts.length === 0) return SAMPLE_CASSETTES;

  const liveSlugs = new Set(liveProducts.map((p) => p.slug));
  return [
    ...liveProducts,
    ...SAMPLE_CASSETTES.filter((p) => !liveSlugs.has(p.slug)),
  ];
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
  const all = await getMergedCatalog();
  return filterAndSortCatalog(all, params);
}

export async function getProductBySlug(
  slug: string
): Promise<ProductCardItem | null> {
  const all = await getMergedCatalog();
  return all.find((item) => item.slug === slug) ?? null;
}

export async function getRelatedProducts(
  product: ProductCardItem,
  limit = 4
): Promise<ProductCardItem[]> {
  const all = await getMergedCatalog();
  return all
    .filter(
      (item) =>
        item.id !== product.id &&
        (item.genreSlug === product.genreSlug ||
          item.countryOfOrigin === product.countryOfOrigin)
    )
    .slice(0, limit);
}
