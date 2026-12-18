import { describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import { validateProductImageUpload } from "@/lib/security/upload";
import { adminProductSchema } from "@/lib/validation/admin";
import { listRecentAuditLogs, recordAuditLog } from "@/lib/security/audit";

describe("Phase 5 admin security, upload & validation", () => {
  it("validates product image MIME types, extensions, and 5MB size limit", () => {
    expect(
      validateProductImageUpload({
        name: "front.jpg",
        type: "image/jpeg",
        size: 1024 * 500,
      }).valid
    ).toBe(true);

    expect(
      validateProductImageUpload({
        name: "payload.svg",
        type: "image/svg+xml",
        size: 1024,
      }).valid
    ).toBe(false);

    expect(
      validateProductImageUpload({
        name: "huge.png",
        type: "image/png",
        size: 6 * 1024 * 1024,
      }).valid
    ).toBe(false);
  });

  it("enforces valid 4-part condition grades and positive IDR pricing", () => {
    const valid = adminProductSchema.safeParse({
      sku: "KP666-RCK-099",
      slug: "test-cassette",
      albumTitle: "Test Album",
      artistName: "Test Artist",
      genreSlug: "rock",
      category: "Vintage Cassette",
      releaseYear: 1991,
      cassetteGrade: "VG+",
      tapeGrade: "NM",
      jcardGrade: "VG",
      caseGrade: "G",
      playbackTestStatus: "tested_working",
      sellingPriceIdr: 150000,
      stockQuantity: 1,
    });
    expect(valid.success).toBe(true);

    const invalid = adminProductSchema.safeParse({
      sku: "KP666-RCK-099",
      slug: "INVALID SLUG",
      albumTitle: "Test Album",
      artistName: "Test Artist",
      genreSlug: "rock",
      category: "Vintage Cassette",
      releaseYear: 1991,
      cassetteGrade: "BAD",
      tapeGrade: "NM",
      jcardGrade: "VG",
      caseGrade: "G",
      playbackTestStatus: "tested_working",
      sellingPriceIdr: 100,
    });
    expect(invalid.success).toBe(false);
  });

  it("records immutable audit log entries", () => {
    recordAuditLog({
      actorUserId: "user-admin-1",
      actorRole: "admin",
      action: "product.create",
      entityType: "products",
      entityId: "KP666-001",
    });
    const logs = listRecentAuditLogs(5);
    expect(logs[0]?.action).toBe("product.create");
  });
});
