import { describe, expect, it } from "vitest";
import { SAMPLE_CASSETTES } from "./sample-catalog";
import { CASSETTE_GRADES, PLAYBACK_TEST_STATUSES } from "./types";

describe("sample cassette catalog", () => {
  it("contains 10 unique SKUs and slugs", () => {
    expect(SAMPLE_CASSETTES).toHaveLength(10);
    const skus = new Set(SAMPLE_CASSETTES.map((item) => item.sku));
    const slugs = new Set(SAMPLE_CASSETTES.map((item) => item.slug));
    expect(skus.size).toBe(10);
    expect(slugs.size).toBe(10);
  });

  it("enforces valid 4-part condition grades and playback status", () => {
    for (const item of SAMPLE_CASSETTES) {
      expect(CASSETTE_GRADES).toContain(item.condition.cassetteGrade);
      expect(CASSETTE_GRADES).toContain(item.condition.tapeGrade);
      expect(CASSETTE_GRADES).toContain(item.condition.jcardGrade);
      expect(CASSETTE_GRADES).toContain(item.condition.caseGrade);
      expect(PLAYBACK_TEST_STATUSES).toContain(
        item.condition.playbackTestStatus
      );
      expect(item.stockQuantity).toBe(1);
    }
  });
});
