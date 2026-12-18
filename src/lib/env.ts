import { z } from "zod";

const publicEnvSchema = z.object({
  NEXT_PUBLIC_SITE_URL: z.string().url().default("http://localhost:3000"),
  NEXT_PUBLIC_SUPABASE_URL: z.string().optional().default(""),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().optional().default(""),
});

const serverEnvSchema = publicEnvSchema.extend({
  SUPABASE_SERVICE_ROLE_KEY: z.string().optional().default(""),
  DEFAULT_CURRENCY: z.literal("IDR").default("IDR"),
  SUPPORTED_DISPLAY_CURRENCIES: z
    .string()
    .default("IDR,USD,EUR,SGD,JPY")
    .transform((val) =>
      val
        .split(",")
        .map((c) => c.trim().toUpperCase())
        .filter(Boolean)
    ),
  INVENTORY_RESERVATION_TIMEOUT_MINUTES: z.coerce
    .number()
    .int()
    .min(5)
    .max(60)
    .default(15),
  PAYMENT_GATEWAY_PROVIDER: z
    .enum(["sandbox", "midtrans", "xendit", "stripe"])
    .default("sandbox"),
  PAYMENT_WEBHOOK_SECRET: z.string().optional().default(""),
  MIDTRANS_SERVER_KEY: z.string().optional().default(""),
  MIDTRANS_IS_PRODUCTION: z
    .enum(["true", "false"])
    .default("false")
    .transform((v) => v === "true"),
});

export function getPublicEnv() {
  const supabaseUrl =
    process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL || "";
  const supabaseAnonKey =
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY ||
    process.env.SUPABASE_ANON_KEY ||
    "";

  return publicEnvSchema.parse({
    NEXT_PUBLIC_SITE_URL:
      process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000",
    NEXT_PUBLIC_SUPABASE_URL: supabaseUrl.trim(),
    NEXT_PUBLIC_SUPABASE_ANON_KEY: supabaseAnonKey.trim(),
  });
}

export function getServerEnv() {
  if (typeof window !== "undefined") {
    throw new Error("getServerEnv() must never be called in the browser.");
  }

  const pub = getPublicEnv();
  const serviceRoleKey =
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.SUPABASE_SECRET_KEY ||
    "";

  return serverEnvSchema.parse({
    NEXT_PUBLIC_SITE_URL: pub.NEXT_PUBLIC_SITE_URL,
    NEXT_PUBLIC_SUPABASE_URL: pub.NEXT_PUBLIC_SUPABASE_URL,
    NEXT_PUBLIC_SUPABASE_ANON_KEY: pub.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    SUPABASE_SERVICE_ROLE_KEY: serviceRoleKey.trim(),
    DEFAULT_CURRENCY: process.env.DEFAULT_CURRENCY || "IDR",
    SUPPORTED_DISPLAY_CURRENCIES:
      process.env.SUPPORTED_DISPLAY_CURRENCIES || "IDR,USD,EUR,SGD,JPY",
    INVENTORY_RESERVATION_TIMEOUT_MINUTES:
      process.env.INVENTORY_RESERVATION_TIMEOUT_MINUTES || 15,
    PAYMENT_GATEWAY_PROVIDER: process.env.PAYMENT_GATEWAY_PROVIDER || "sandbox",
    PAYMENT_WEBHOOK_SECRET: process.env.PAYMENT_WEBHOOK_SECRET || "",
    MIDTRANS_SERVER_KEY: (process.env.MIDTRANS_SERVER_KEY || "").trim(),
    MIDTRANS_IS_PRODUCTION:
      process.env.MIDTRANS_IS_PRODUCTION === "true" ? "true" : "false",
  });
}

export function isSupabaseConfigured(): boolean {
  const env = getPublicEnv();
  return Boolean(
    env.NEXT_PUBLIC_SUPABASE_URL.startsWith("http") &&
      env.NEXT_PUBLIC_SUPABASE_ANON_KEY.length > 0
  );
}
