export const SUPPORTED_CURRENCIES = ["IDR", "USD", "EUR", "SGD", "JPY"] as const;
export type DisplayCurrency = (typeof SUPPORTED_CURRENCIES)[number];

export interface CurrencyConfig {
  code: DisplayCurrency;
  symbol: string;
  locale: string;
  decimals: number;
  /** Units of foreign currency per 1 IDR (configurable in store_settings later). */
  rateFromIdr: number;
}

/**
 * Authoritative base pricing is always stored in integer IDR.
 * These fallback display rates are used strictly for visual currency estimation
 * when live store_settings rates are not yet loaded.
 */
export const DEFAULT_CURRENCY_MAP: Record<DisplayCurrency, CurrencyConfig> = {
  IDR: {
    code: "IDR",
    symbol: "Rp",
    locale: "id-ID",
    decimals: 0,
    rateFromIdr: 1,
  },
  USD: {
    code: "USD",
    symbol: "$",
    locale: "en-US",
    decimals: 2,
    rateFromIdr: 1 / 16000,
  },
  EUR: {
    code: "EUR",
    symbol: "€",
    locale: "en-IE",
    decimals: 2,
    rateFromIdr: 1 / 17200,
  },
  SGD: {
    code: "SGD",
    symbol: "S$",
    locale: "en-SG",
    decimals: 2,
    rateFromIdr: 1 / 11900,
  },
  JPY: {
    code: "JPY",
    symbol: "¥",
    locale: "ja-JP",
    decimals: 0,
    rateFromIdr: 1 / 105,
  },
};

export function isSupportedCurrency(value: string): value is DisplayCurrency {
  return (SUPPORTED_CURRENCIES as readonly string[]).includes(value);
}

/**
 * Converts an integer IDR base price into the selected display currency without
 * mutating the underlying integer IDR value.
 */
export function convertFromIdr(
  amountIdr: number,
  targetCurrency: DisplayCurrency,
  ratesOverride?: Partial<Record<DisplayCurrency, number>>
): number {
  if (!Number.isFinite(amountIdr) || amountIdr < 0) {
    throw new RangeError("amountIdr must be a non-negative finite number");
  }

  if (targetCurrency === "IDR") {
    return Math.round(amountIdr);
  }

  const rate =
    ratesOverride?.[targetCurrency] ?? DEFAULT_CURRENCY_MAP[targetCurrency].rateFromIdr;
  const converted = amountIdr * rate;
  const decimals = DEFAULT_CURRENCY_MAP[targetCurrency].decimals;

  if (decimals === 0) {
    return Math.round(converted);
  }

  const factor = 10 ** decimals;
  return Math.round(converted * factor) / factor;
}

export function formatCurrency(
  amountIdr: number,
  displayCurrency: DisplayCurrency = "IDR",
  ratesOverride?: Partial<Record<DisplayCurrency, number>>
): string {
  const config = DEFAULT_CURRENCY_MAP[displayCurrency];
  const converted = convertFromIdr(amountIdr, displayCurrency, ratesOverride);

  return new Intl.NumberFormat(config.locale, {
    style: "currency",
    currency: config.code,
    minimumFractionDigits: config.decimals,
    maximumFractionDigits: config.decimals,
  }).format(converted);
}
