import { describe, expect, it } from "vitest";
import { filterAndSortCatalog } from "./queries";
import { SAMPLE_CASSETTES } from "./sample-catalog";

describe("catalog filtering and sorting", () => {
  it("filters by search query across artist, title, and SKU", () => {
    const res = filterAndSortCatalog(SAMPLE_CASSETTES, { q: "nirvana" });
    expect(res).toHaveLength(1);
    expect(res[0]?.sku).toBe("KP666-ALT-001");
  });

  it("filters by genre and tape grade", () => {
    const res = filterAndSortCatalog(SAMPLE_CASSETTES, {
      genre: "metal",
      grade: "VG+",
    });
    expect(res.length).toBeGreaterThanOrEqual(2);
    expect(res.every((item) => item.genreSlug === "metal")).toBe(true);
  });

  it("sorts by price ascending and descending", () => {
    const asc = filterAndSortCatalog(SAMPLE_CASSETTES, { sort: "price_asc" });
    const desc = filterAndSortCatalog(SAMPLE_CASSETTES, { sort: "price_desc" });
    expect(asc[0]!.sellingPriceIdr).toBeLessThanOrEqual(
      asc[asc.length - 1]!.sellingPriceIdr
    );
    expect(desc[0]!.sellingPriceIdr).toBeGreaterThanOrEqual(
      desc[desc.length - 1]!.sellingPriceIdr
    );
  });
});
