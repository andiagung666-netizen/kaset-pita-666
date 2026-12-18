export interface ShippingQuote {
  zoneCode: string;
  zoneNameId: string;
  zoneNameEn: string;
  methodCode: string;
  methodNameId: string;
  methodNameEn: string;
  rateIdr: number;
  estimatedDaysMin: number;
  estimatedDaysMax: number;
  isInternational: boolean;
}

interface ZoneRule {
  code: string;
  nameId: string;
  nameEn: string;
  countries: string[];
  methods: Array<{
    methodCode: string;
    nameId: string;
    nameEn: string;
    baseRateIdr: number;
    estimatedDaysMin: number;
    estimatedDaysMax: number;
  }>;
}

/**
 * Admin-managed shipping zones and rates (matches 0004 migration seed).
 * Never invents rates for unconfirmed destination countries.
 */
const ADMIN_SHIPPING_ZONES: ZoneRule[] = [
  {
    code: "ID_DOMESTIC",
    nameId: "Indonesia Domestik",
    nameEn: "Indonesia Domestic",
    countries: ["ID"],
    methods: [
      {
        methodCode: "REG_ID",
        nameId: "Kurir Reguler Terlacak (Indonesia)",
        nameEn: "Tracked Domestic Courier",
        baseRateIdr: 25000,
        estimatedDaysMin: 2,
        estimatedDaysMax: 5,
      },
    ],
  },
  {
    code: "SEA",
    nameId: "Asia Tenggara",
    nameEn: "Southeast Asia",
    countries: ["SG", "MY", "TH", "PH", "VN", "BN"],
    methods: [
      {
        methodCode: "SEA_AIR",
        nameId: "Pengiriman Udara Terlacak (Asia Tenggara)",
        nameEn: "Tracked Air Parcel (SEA)",
        baseRateIdr: 165000,
        estimatedDaysMin: 5,
        estimatedDaysMax: 10,
      },
    ],
  },
  {
    code: "INTL_MAJOR",
    nameId: "Internasional (APAC, Eropa & Amerika Utara)",
    nameEn: "International (APAC, Europe & North America)",
    countries: ["JP", "KR", "AU", "NZ", "US", "CA", "GB", "DE", "FR", "NL"],
    methods: [
      {
        methodCode: "INTL_EMS",
        nameId: "Pos Ekspres Internasional Terlacak",
        nameEn: "International Tracked Express",
        baseRateIdr: 385000,
        estimatedDaysMin: 7,
        estimatedDaysMax: 14,
      },
    ],
  },
];

export const SUPPORTED_SHIPPING_COUNTRIES = [
  { code: "ID", label: "Indonesia" },
  { code: "SG", label: "Singapore" },
  { code: "MY", label: "Malaysia" },
  { code: "TH", label: "Thailand" },
  { code: "PH", label: "Philippines" },
  { code: "VN", label: "Vietnam" },
  { code: "BN", label: "Brunei Darussalam" },
  { code: "JP", label: "Japan" },
  { code: "KR", label: "South Korea" },
  { code: "AU", label: "Australia" },
  { code: "NZ", label: "New Zealand" },
  { code: "US", label: "United States" },
  { code: "CA", label: "Canada" },
  { code: "GB", label: "United Kingdom" },
  { code: "DE", label: "Germany" },
  { code: "FR", label: "France" },
  { code: "NL", label: "Netherlands" },
] as const;

export function getShippingQuotesForCountry(
  countryCode: string
): ShippingQuote[] {
  const normalized = countryCode.trim().toUpperCase();
  const zone = ADMIN_SHIPPING_ZONES.find((z) =>
    z.countries.includes(normalized)
  );
  if (!zone) {
    return [];
  }

  return zone.methods.map((m) => ({
    zoneCode: zone.code,
    zoneNameId: zone.nameId,
    zoneNameEn: zone.nameEn,
    methodCode: m.methodCode,
    methodNameId: m.nameId,
    methodNameEn: m.nameEn,
    rateIdr: m.baseRateIdr,
    estimatedDaysMin: m.estimatedDaysMin,
    estimatedDaysMax: m.estimatedDaysMax,
    isInternational: normalized !== "ID",
  }));
}

export function resolveShippingQuote(
  countryCode: string,
  methodCode: string
): ShippingQuote | null {
  const quotes = getShippingQuotesForCountry(countryCode);
  return quotes.find((q) => q.methodCode === methodCode) ?? null;
}
