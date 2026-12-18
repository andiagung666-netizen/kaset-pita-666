import { beforeEach, describe, expect, it } from "vitest";
import {
  checkRateLimit,
  resetRateLimiterForTests,
} from "./rate-limit";
import { getPublicEnv, getServerEnv } from "@/lib/env";
import { buildProductJsonLd } from "@/lib/seo/structured-data";
import { SAMPLE_CASSETTES } from "@/features/catalog/sample-catalog";

describe("Phase 6 security hardening, rate limiting & SEO", () => {
  beforeEach(() => {
    resetRateLimiterForTests();
  });

  it("enforces rate limit quota and resets after window expires", () => {
    const t0 = 1_700_000_000_000;
    expect(checkRateLimit("ip:1", 2, 10_000, t0).allowed).toBe(true);
    expect(checkRateLimit("ip:1", 2, 10_000, t0 + 100).allowed).toBe(true);

    const blocked = checkRateLimit("ip:1", 2, 10_000, t0 + 200);
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSeconds).toBeGreaterThan(0);

    expect(checkRateLimit("ip:1", 2, 10_000, t0 + 10_001).allowed).toBe(true);
  });

  it("never leaks server-only secrets in getPublicEnv()", () => {
    const pub = getPublicEnv() as Record<string, unknown>;
    expect(pub.SUPABASE_SERVICE_ROLE_KEY).toBeUndefined();
    expect(pub.PAYMENT_WEBHOOK_SECRET).toBeUndefined();
    expect(typeof getServerEnv().DEFAULT_CURRENCY).toBe("string");
  });

  it("builds valid schema.org/Product JSON-LD with UsedCondition and IDR price", () => {
    const jsonLd = buildProductJsonLd(
      SAMPLE_CASSETTES[0]!,
      "https://kasetpita666.com",
      "id"
    );
    expect(jsonLd["@type"]).toBe("Product");
    expect(jsonLd.offers.priceCurrency).toBe("IDR");
    expect(jsonLd.offers.itemCondition).toBe("https://schema.org/UsedCondition");
  });
});
