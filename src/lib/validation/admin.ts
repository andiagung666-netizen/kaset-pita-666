import { z } from "zod";
import {
  CASSETTE_GRADES,
  PLAYBACK_TEST_STATUSES,
} from "@/features/catalog/types";

export const adminProductSchema = z.object({
  sku: z.string().trim().min(3).max(60),
  slug: z
    .string()
    .trim()
    .min(3)
    .max(120)
    .regex(/^[a-z0-9-]+$/, "Slug must contain lowercase letters, numbers, or hyphens"),
  albumTitle: z.string().trim().min(1).max(160),
  artistName: z.string().trim().min(1).max(160),
  genreSlug: z.string().trim().min(1).max(60),
  category: z.string().trim().min(1).max(80),
  releaseYear: z.coerce.number().int().min(1950).max(2100).nullable(),
  recordLabel: z.string().trim().max(120).default(""),
  countryOfOrigin: z.string().trim().min(2).max(80).default("Indonesia"),
  cassetteGrade: z.enum(CASSETTE_GRADES),
  tapeGrade: z.enum(CASSETTE_GRADES),
  jcardGrade: z.enum(CASSETTE_GRADES),
  caseGrade: z.enum(CASSETTE_GRADES),
  playbackTestStatus: z.enum(PLAYBACK_TEST_STATUSES),
  playbackTestNotes: z.string().trim().max(500).default(""),
  physicalDefects: z.string().trim().max(500).default(""),
  sellingPriceIdr: z.coerce.number().int().min(1000).max(100_000_000),
  stockQuantity: z.coerce.number().int().min(0).max(1000).default(1),
});

export const adminOrderUpdateSchema = z.object({
  orderNumber: z.string().trim().min(5).max(40),
  orderStatus: z.enum([
    "pending_payment",
    "paid",
    "processing",
    "shipped",
    "delivered",
    "cancelled",
    "refunded",
  ]),
  trackingNumber: z.string().trim().max(100).optional().default(""),
  carrierName: z.string().trim().max(80).optional().default(""),
});

export const adminSettingsSchema = z.object({
  storeName: z.string().trim().min(2).max(80),
  announcementId: z.string().trim().max(300),
  announcementEn: z.string().trim().max(300),
  reservationTimeoutMinutes: z.coerce.number().int().min(5).max(60),
  whatsappNumber: z.string().trim().max(30).optional().default(""),
});
