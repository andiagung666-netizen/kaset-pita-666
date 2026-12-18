import { getTranslations, setRequestLocale } from "next-intl/server";
import { INITIAL_GENRES } from "@/config/store";
import {
  getCatalogProducts,
  type CatalogSort,
} from "@/features/catalog/queries";
import { CASSETTE_GRADES, type CassetteGrade } from "@/features/catalog/types";
import { PhasePreviewPage } from "@/components/layout/PhasePreviewPage";
import { ProductCard } from "@/components/home/ProductCard";
import { EmptyState } from "@/components/ui/state-feedback";

export default async function ShopPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{
    q?: string;
    genre?: string;
    category?: string;
    grade?: string;
    sort?: string;
  }>;
}) {
  const { locale } = await params;
  const sp = await searchParams;
  setRequestLocale(locale);

  const t = await getTranslations("pages");
  const tSearch = await getTranslations("search");

  const validGrade = CASSETTE_GRADES.includes(sp.grade as CassetteGrade)
    ? (sp.grade as CassetteGrade)
    : undefined;
  const validSort: CatalogSort =
    sp.sort === "price_asc" || sp.sort === "price_desc" ? sp.sort : "newest";

  const products = await getCatalogProducts({
    q: sp.q,
    genre: sp.genre,
    category: sp.category,
    grade: validGrade,
    sort: validSort,
  });

  return (
    <PhasePreviewPage title={t("shopTitle")} description={t("shopDescription")}>
      {/* Filter & Sort Bar */}
      <form
        method="get"
        className="mb-8 grid grid-cols-1 gap-3 border border-secondary bg-surface p-4 sm:grid-cols-2 lg:grid-cols-5"
      >
        <input
          type="search"
          name="q"
          defaultValue={sp.q ?? ""}
          placeholder={tSearch("placeholder")}
          className="border border-secondary bg-background px-3 py-2 text-xs text-ivory placeholder:text-muted focus:border-primary focus:outline-none lg:col-span-2"
        />

        <select
          name="genre"
          defaultValue={sp.genre ?? ""}
          className="border border-secondary bg-background px-3 py-2 font-mono text-xs text-ivory focus:border-primary focus:outline-none"
        >
          <option value="">All Genres</option>
          {INITIAL_GENRES.map((g) => (
            <option key={g.slug} value={g.slug}>
              {g.label}
            </option>
          ))}
        </select>

        <select
          name="grade"
          defaultValue={validGrade ?? ""}
          className="border border-secondary bg-background px-3 py-2 font-mono text-xs text-ivory focus:border-primary focus:outline-none"
        >
          <option value="">All Tape Grades</option>
          {CASSETTE_GRADES.map((g) => (
            <option key={g} value={g}>
              {g}
            </option>
          ))}
        </select>

        <div className="flex gap-2">
          <select
            name="sort"
            defaultValue={validSort}
            className="flex-1 border border-secondary bg-background px-3 py-2 font-mono text-xs text-ivory focus:border-primary focus:outline-none"
          >
            <option value="newest">Newest</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
          </select>
          <button
            type="submit"
            className="border border-primary bg-primary px-4 py-2 font-mono text-xs font-bold uppercase text-white hover:bg-accent cursor-pointer"
          >
            Filter
          </button>
        </div>
      </form>

      {products.length === 0 ? (
        <EmptyState
          title={tSearch("noResults")}
          description={t("shopDescription")}
        />
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {products.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </PhasePreviewPage>
  );
}
