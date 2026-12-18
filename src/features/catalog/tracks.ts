import { z } from "zod";
import type { ProductTrack } from "./types";

const safePreviewAudioUrlSchema = z
  .string()
  .trim()
  .refine(
    (val) => {
      if (val.startsWith("/audio/") && !val.includes("..")) {
        return true;
      }
      try {
        const parsed = new URL(val);
        return parsed.protocol === "https:";
      } catch {
        return false;
      }
    },
    { message: "Preview audio URL must be a valid https:// URL or /audio/ path" }
  );

export const productTrackSchema = z.object({
  side: z.enum(["A", "B"]),
  trackNumber: z.coerce.number().int().min(1).max(99),
  title: z.string().trim().min(1, "Track title is required").max(160),
  duration: z.string().trim().max(12).optional(),
  previewAudioUrl: safePreviewAudioUrlSchema
    .optional()
    .or(z.literal("").transform(() => undefined)),
});

/**
 * Parses admin-entered tracklist lines in format:
 *   A | 1 | Serve the Servants | 03:36
 *   B | 1 | Pennyroyal Tea | 03:37
 */
export function parseTracklistText(raw: string): ProductTrack[] {
  const lines = raw
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  return lines.map((line, idx) => {
    const parts = line.split("|").map((p) => p.trim());
    if (parts.length < 3) {
      throw new Error(
        `Track line ${idx + 1} must use format: Side (A/B) | Track# | Title | Optional Duration`
      );
    }

    const parsed = productTrackSchema.safeParse({
      side: parts[0]?.toUpperCase(),
      trackNumber: parts[1],
      title: parts[2],
      duration: parts[3] || undefined,
      previewAudioUrl: parts[4] || undefined,
    });

    if (!parsed.success) {
      throw new Error(
        `Invalid track on line ${idx + 1}: ${parsed.error.issues[0]?.message ?? "Invalid format"}`
      );
    }

    return parsed.data;
  });
}
