import "server-only";
import { createHash, randomBytes, timingSafeEqual } from "node:crypto";

export function generateGuestAccessToken(): {
  rawToken: string;
  tokenHash: string;
} {
  const rawToken = randomBytes(24).toString("hex");
  return {
    rawToken,
    tokenHash: hashGuestAccessToken(rawToken),
  };
}

export function hashGuestAccessToken(rawToken: string): string {
  return createHash("sha256").update(rawToken, "utf8").digest("hex");
}

export function verifyGuestAccessToken(
  rawToken: string | null | undefined,
  expectedHash: string | null | undefined
): boolean {
  if (!rawToken || !expectedHash) return false;
  const candidateHash = hashGuestAccessToken(rawToken);
  const a = Buffer.from(candidateHash, "hex");
  const b = Buffer.from(expectedHash, "hex");
  if (a.length !== b.length) return false;
  return timingSafeEqual(a, b);
}
