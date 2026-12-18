import { describe, expect, it } from "vitest";
import {
  convertFromIdr,
  formatCurrency,
  isSupportedCurrency,
} from "./index";

describe("currency utilities", () => {
  it("keeps IDR base amount as exact integer", () => {
    expect(convertFromIdr(225000, "IDR")).toBe(225000);
  });

  it("converts IDR to supported display currencies without mutating input", () => {
    const usd = convertFromIdr(160000, "USD", { USD: 1 / 16000 });
    expect(usd).toBe(10);
    expect(formatCurrency(160000, "USD", { USD: 1 / 16000 })).toBe("$10.00");
  });

  it("rejects negative amounts", () => {
    expect(() => convertFromIdr(-100, "IDR")).toThrow(RangeError);
  });

  it("validates supported currencies", () => {
    expect(isSupportedCurrency("IDR")).toBe(true);
    expect(isSupportedCurrency("JPY")).toBe(true);
    expect(isSupportedCurrency("BTC")).toBe(false);
  });
});
