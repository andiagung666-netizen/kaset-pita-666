"use server";

import { revalidatePath } from "next/cache";
import { requireAdminUser } from "@/lib/auth/guards";
import { isOwnerRole } from "@/lib/auth/roles";
import { recordAuditLog } from "@/lib/security/audit";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import {
  adminOrderUpdateSchema,
  adminProductSchema,
  adminSettingsSchema,
} from "@/lib/validation/admin";
import { parseTracklistText } from "@/features/catalog/tracks";
import { updateOrderFulfillmentStatusInMemory } from "@/features/orders/service";
import {
  sanitizeStorageFilename,
  validateProductAudioUpload,
  validateProductImageUpload,
} from "@/lib/security/upload";

const PRODUCT_MEDIA_BUCKET = "product-media";

export interface AdminActionResult {
  ok: boolean;
  message: string;
  slug?: string;
}

async function ensureProductMediaBucket(
  supabaseAdmin: NonNullable<ReturnType<typeof createSupabaseAdminClient>>
) {
  const { data: buckets } = await supabaseAdmin.storage.listBuckets();
  const exists = (buckets ?? []).some((b) => b.name === PRODUCT_MEDIA_BUCKET);
  if (!exists) {
    await supabaseAdmin.storage.createBucket(PRODUCT_MEDIA_BUCKET, {
      public: true,
      fileSizeLimit: 10 * 1024 * 1024,
    });
  }
}

export async function adminCreateProductAction(
  formData: FormData
): Promise<AdminActionResult> {
  const actor = await requireAdminUser();

  const parsed = adminProductSchema.safeParse({
    sku: formData.get("sku"),
    slug: formData.get("slug"),
    albumTitle: formData.get("albumTitle"),
    artistName: formData.get("artistName"),
    genreSlug: formData.get("genreSlug"),
    category: formData.get("category"),
    releaseYear: formData.get("releaseYear") || null,
    recordLabel: formData.get("recordLabel") || "",
    countryOfOrigin: formData.get("countryOfOrigin") || "Indonesia",
    cassetteGrade: formData.get("cassetteGrade"),
    tapeGrade: formData.get("tapeGrade"),
    jcardGrade: formData.get("jcardGrade"),
    caseGrade: formData.get("caseGrade"),
    playbackTestStatus: formData.get("playbackTestStatus"),
    playbackTestNotes: formData.get("playbackTestNotes") || "",
    physicalDefects: formData.get("physicalDefects") || "",
    sellingPriceIdr: formData.get("sellingPriceIdr"),
    stockQuantity: formData.get("stockQuantity") || 1,
  });

  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Invalid product payload",
    };
  }

  let parsedTracks: ReturnType<typeof parseTracklistText> = [];
  const rawTracklist = String(formData.get("tracklistText") ?? "").trim();
  if (rawTracklist) {
    try {
      parsedTracks = parseTracklistText(rawTracklist);
    } catch (err) {
      return {
        ok: false,
        message: err instanceof Error ? err.message : "Invalid tracklist format",
      };
    }
  }

  const frontImageEntry = formData.get("frontImage");
  const frontImage =
    frontImageEntry instanceof File && frontImageEntry.size > 0
      ? frontImageEntry
      : null;

  const galleryImages = formData
    .getAll("galleryImages")
    .filter((entry): entry is File => entry instanceof File && entry.size > 0)
    .slice(0, 4);

  const audioEntry = formData.get("previewAudio");
  const previewAudio =
    audioEntry instanceof File && audioEntry.size > 0 ? audioEntry : null;

  if (frontImage) {
    const check = validateProductImageUpload(frontImage);
    if (!check.valid) {
      return { ok: false, message: `Foto utama: ${check.error}` };
    }
  }

  for (const img of galleryImages) {
    const check = validateProductImageUpload(img);
    if (!check.valid) {
      return { ok: false, message: `Foto galeri (${img.name}): ${check.error}` };
    }
  }

  if (previewAudio) {
    const check = validateProductAudioUpload(previewAudio);
    if (!check.valid) {
      return { ok: false, message: `Audio preview: ${check.error}` };
    }
  }

  const isFeatured = formData.get("isFeatured") === "on";
  const isNewArrival = formData.get("isNewArrival") !== "off";
  const isRareFind = formData.get("isRareFind") === "on";

  const supabaseAdmin = createSupabaseAdminClient();
  if (supabaseAdmin) {
    const uploadedImages: Array<{
      url: string;
      alt: string;
      role: "front" | "detail";
      isPrimary: boolean;
    }> = [];
    let uploadedAudioUrl: string | null = null;

    if (frontImage || galleryImages.length > 0 || previewAudio) {
      await ensureProductMediaBucket(supabaseAdmin);

      const safeSku = sanitizeStorageFilename(parsed.data.sku);
      const stamp = Date.now();

      if (frontImage) {
        const path = `products/${safeSku}/${stamp}-front-${sanitizeStorageFilename(frontImage.name)}`;
        const bytes = Buffer.from(await frontImage.arrayBuffer());
        const { error: uploadErr } = await supabaseAdmin.storage
          .from(PRODUCT_MEDIA_BUCKET)
          .upload(path, bytes, {
            contentType: frontImage.type,
            upsert: false,
          });
        if (uploadErr) {
          return {
            ok: false,
            message: `Gagal mengunggah foto utama ke Supabase Storage: ${uploadErr.message}`,
          };
        }
        const { data: pub } = supabaseAdmin.storage
          .from(PRODUCT_MEDIA_BUCKET)
          .getPublicUrl(path);
        uploadedImages.push({
          url: pub.publicUrl,
          alt: `${parsed.data.artistName} — ${parsed.data.albumTitle} cassette`,
          role: "front",
          isPrimary: true,
        });
      }

      for (let i = 0; i < galleryImages.length; i++) {
        const img = galleryImages[i];
        const path = `products/${safeSku}/${stamp}-gallery-${i + 1}-${sanitizeStorageFilename(img.name)}`;
        const bytes = Buffer.from(await img.arrayBuffer());
        const { error: uploadErr } = await supabaseAdmin.storage
          .from(PRODUCT_MEDIA_BUCKET)
          .upload(path, bytes, {
            contentType: img.type,
            upsert: false,
          });
        if (!uploadErr) {
          const { data: pub } = supabaseAdmin.storage
            .from(PRODUCT_MEDIA_BUCKET)
            .getPublicUrl(path);
          uploadedImages.push({
            url: pub.publicUrl,
            alt: `${parsed.data.artistName} — ${parsed.data.albumTitle} detail ${i + 1}`,
            role: "detail",
            isPrimary: !frontImage && i === 0,
          });
        }
      }

      if (previewAudio) {
        const path = `audio/${safeSku}/${stamp}-${sanitizeStorageFilename(previewAudio.name)}`;
        const bytes = Buffer.from(await previewAudio.arrayBuffer());
        const { error: audioErr } = await supabaseAdmin.storage
          .from(PRODUCT_MEDIA_BUCKET)
          .upload(path, bytes, {
            contentType: previewAudio.type || "audio/mpeg",
            upsert: false,
          });
        if (audioErr) {
          return {
            ok: false,
            message: `Gagal mengunggah audio preview: ${audioErr.message}`,
          };
        }
        const { data: pub } = supabaseAdmin.storage
          .from(PRODUCT_MEDIA_BUCKET)
          .getPublicUrl(path);
        uploadedAudioUrl = pub.publicUrl;
      }
    }

    const { data, error } = await supabaseAdmin
      .from("products")
      .insert({
        sku: parsed.data.sku,
        slug: parsed.data.slug,
        album_title: parsed.data.albumTitle,
        artist_name: parsed.data.artistName,
        release_year: parsed.data.releaseYear,
        record_label: parsed.data.recordLabel || "Independent / Archive",
        country_of_origin: parsed.data.countryOfOrigin,
        cassette_grade: parsed.data.cassetteGrade,
        tape_grade: parsed.data.tapeGrade,
        jcard_grade: parsed.data.jcardGrade,
        case_grade: parsed.data.caseGrade,
        playback_test_status: parsed.data.playbackTestStatus,
        playback_test_notes_id: parsed.data.playbackTestNotes,
        playback_test_notes_en: parsed.data.playbackTestNotes,
        physical_defects_id: parsed.data.physicalDefects,
        physical_defects_en: parsed.data.physicalDefects,
        selling_price_idr: parsed.data.sellingPriceIdr,
        is_featured: isFeatured,
        is_new_arrival: isNewArrival,
        is_rare_find: isRareFind,
        publication_status: "published",
        published_at: new Date().toISOString(),
      })
      .select("id")
      .single();

    if (error) {
      if (error.code === "23505") {
        return {
          ok: false,
          message: "SKU atau Slug sudah digunakan oleh produk lain. Gunakan SKU & Slug yang unik.",
        };
      }
      return {
        ok: false,
        message: `Gagal menyimpan produk ke database: ${error.message}`,
      };
    }

    if (uploadedImages.length > 0) {
      await supabaseAdmin.from("product_images").insert(
        uploadedImages.map((img, idx) => ({
          product_id: data.id,
          image_url: img.url,
          alt_text: img.alt,
          image_role: img.role,
          is_primary: img.isPrimary,
          sort_order: idx,
        }))
      );
    }

    const tracksToInsert =
      parsedTracks.length > 0
        ? parsedTracks.map((tr, idx) => ({
            product_id: data.id,
            side: tr.side,
            track_number: tr.trackNumber,
            title: tr.title,
            duration: tr.duration ?? null,
            preview_audio_url:
              tr.previewAudioUrl ?? (idx === 0 ? uploadedAudioUrl : null),
            sort_order: idx,
          }))
        : uploadedAudioUrl
          ? [
              {
                product_id: data.id,
                side: "A" as const,
                track_number: 1,
                title: `${parsed.data.albumTitle} (Audio Preview)`,
                duration: "00:20",
                preview_audio_url: uploadedAudioUrl,
                sort_order: 0,
              },
            ]
          : [];

    if (tracksToInsert.length > 0) {
      await supabaseAdmin.from("product_tracks").insert(tracksToInsert);
    }

    // Create individual inventory unit records using `unit_code` (schema 0001)
    const unitCount = Math.max(1, parsed.data.stockQuantity);
    const inventoryRows = Array.from({ length: unitCount }, (_, idx) => ({
      product_id: data.id,
      unit_code:
        unitCount === 1
          ? parsed.data.sku
          : `${parsed.data.sku}-U${idx + 1}`,
      status: "available",
    }));
    await supabaseAdmin.from("inventory_units").insert(inventoryRows);

    // Link genre if found in catalog genres table
    const { data: genreRow } = await supabaseAdmin
      .from("genres")
      .select("id")
      .eq("slug", parsed.data.genreSlug)
      .maybeSingle();

    if (genreRow?.id) {
      await supabaseAdmin.from("product_genres").insert({
        product_id: data.id,
        genre_id: genreRow.id,
      });
    }

    await supabaseAdmin.from("audit_logs").insert({
      actor_user_id: actor.userId,
      actor_role: actor.role,
      action: "product.create",
      entity_type: "products",
      entity_id: data.id,
      metadata: {
        sku: parsed.data.sku,
        stockQuantity: parsed.data.stockQuantity,
        imageCount: uploadedImages.length,
        hasAudio: Boolean(uploadedAudioUrl),
        trackCount: tracksToInsert.length,
      },
    });

    recordAuditLog({
      actorUserId: actor.userId,
      actorRole: actor.role,
      action: "product.create",
      entityType: "products",
      entityId: data.id,
      metadata: {
        sku: parsed.data.sku,
        imageCount: uploadedImages.length,
        trackCount: tracksToInsert.length,
      },
    });
  } else {
    recordAuditLog({
      actorUserId: actor.userId,
      actorRole: actor.role,
      action: "product.create.preview",
      entityType: "products",
      entityId: parsed.data.sku,
      metadata: { sku: parsed.data.sku, trackCount: parsedTracks.length },
    });
  }

  revalidatePath("/");
  revalidatePath("/shop");
  revalidatePath("/new-arrivals");
  revalidatePath("/rare-finds");
  revalidatePath("/admin/products");
  return {
    ok: true,
    slug: parsed.data.slug,
    message: `Kaset ${parsed.data.artistName} — ${parsed.data.albumTitle} (${parsed.data.sku}) berhasil diunggah & dipublikasikan!`,
  };
}

export async function adminSaveProductTracksAction(
  formData: FormData
): Promise<AdminActionResult> {
  const actor = await requireAdminUser();
  const productId = String(formData.get("productId") ?? "").trim();
  const rawTracklist = String(formData.get("tracklistText") ?? "").trim();

  if (!productId) {
    return { ok: false, message: "Product ID is required." };
  }

  let parsedTracks: ReturnType<typeof parseTracklistText> = [];
  if (rawTracklist) {
    try {
      parsedTracks = parseTracklistText(rawTracklist);
    } catch (err) {
      return {
        ok: false,
        message: err instanceof Error ? err.message : "Invalid tracklist format",
      };
    }
  }

  const supabaseAdmin = createSupabaseAdminClient();
  if (supabaseAdmin) {
    await supabaseAdmin
      .from("product_tracks")
      .delete()
      .eq("product_id", productId);

    if (parsedTracks.length > 0) {
      const { error } = await supabaseAdmin.from("product_tracks").insert(
        parsedTracks.map((tr, idx) => ({
          product_id: productId,
          side: tr.side,
          track_number: tr.trackNumber,
          title: tr.title,
          duration: tr.duration ?? null,
          preview_audio_url: tr.previewAudioUrl ?? null,
          sort_order: idx,
        }))
      );
      if (error) {
        return { ok: false, message: "Failed to save tracks in database." };
      }
    }
  }

  recordAuditLog({
    actorUserId: actor.userId,
    actorRole: actor.role,
    action: "product_tracks.update",
    entityType: "product_tracks",
    entityId: productId,
    metadata: { trackCount: parsedTracks.length },
  });

  revalidatePath(`/admin/products/${productId}`);
  return {
    ok: true,
    message: `Saved ${parsedTracks.length} track(s) for product ${productId}.`,
  };
}

export async function adminUpdateOrderAction(
  formData: FormData
): Promise<AdminActionResult> {
  const actor = await requireAdminUser();

  const parsed = adminOrderUpdateSchema.safeParse({
    orderNumber: formData.get("orderNumber"),
    orderStatus: formData.get("orderStatus"),
    trackingNumber: formData.get("trackingNumber") || "",
    carrierName: formData.get("carrierName") || "",
  });

  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Invalid order update",
    };
  }

  const supabaseAdmin = createSupabaseAdminClient();
  if (supabaseAdmin) {
    const { data: updatedOrder, error } = await supabaseAdmin
      .from("orders")
      .update({
        order_status: parsed.data.orderStatus,
        updated_at: new Date().toISOString(),
      })
      .eq("order_number", parsed.data.orderNumber)
      .select("id")
      .maybeSingle();

    if (error || !updatedOrder) {
      return {
        ok: false,
        message: "Order not found or database update failed.",
      };
    }

    if (parsed.data.trackingNumber) {
      await supabaseAdmin.from("shipments").upsert(
        {
          order_id: updatedOrder.id,
          carrier_name: parsed.data.carrierName || "Standard Carrier",
          tracking_number: parsed.data.trackingNumber,
          status:
            parsed.data.orderStatus === "delivered"
              ? "delivered"
              : parsed.data.orderStatus === "shipped"
                ? "in_transit"
                : "preparing",
          updated_at: new Date().toISOString(),
        },
        { onConflict: "order_id" }
      );
    }

    await supabaseAdmin.from("audit_logs").insert({
      actor_user_id: actor.userId,
      actor_role: actor.role,
      action: "order.update_status",
      entity_type: "orders",
      entity_id: parsed.data.orderNumber,
      metadata: {
        orderStatus: parsed.data.orderStatus,
        trackingNumber: parsed.data.trackingNumber,
        carrierName: parsed.data.carrierName,
      },
    });
  } else {
    updateOrderFulfillmentStatusInMemory(
      parsed.data.orderNumber,
      parsed.data.orderStatus
    );
  }

  recordAuditLog({
    actorUserId: actor.userId,
    actorRole: actor.role,
    action: "order.update_status",
    entityType: "orders",
    entityId: parsed.data.orderNumber,
    metadata: {
      orderStatus: parsed.data.orderStatus,
      trackingNumber: parsed.data.trackingNumber,
    },
  });

  revalidatePath("/admin/orders");
  return {
    ok: true,
    message: `Order ${parsed.data.orderNumber} updated to ${parsed.data.orderStatus}.`,
  };
}

export async function adminUpdateSettingsAction(
  formData: FormData
): Promise<AdminActionResult> {
  const actor = await requireAdminUser();
  if (!isOwnerRole(actor.role)) {
    return {
      ok: false,
      message: "Only Owner role may modify global store settings.",
    };
  }

  const parsed = adminSettingsSchema.safeParse({
    storeName: formData.get("storeName"),
    announcementId: formData.get("announcementId") || "",
    announcementEn: formData.get("announcementEn") || "",
    reservationTimeoutMinutes: formData.get("reservationTimeoutMinutes"),
    whatsappNumber: formData.get("whatsappNumber") || "",
  });

  if (!parsed.success) {
    return {
      ok: false,
      message: parsed.error.issues[0]?.message ?? "Invalid settings",
    };
  }

  const supabaseAdmin = createSupabaseAdminClient();
  if (supabaseAdmin) {
    const { error } = await supabaseAdmin.from("store_settings").upsert({
      id: 1,
      store_name: parsed.data.storeName,
      announcement_id: parsed.data.announcementId,
      announcement_en: parsed.data.announcementEn,
      reservation_timeout_minutes: parsed.data.reservationTimeoutMinutes,
      whatsapp_number: parsed.data.whatsappNumber,
      updated_at: new Date().toISOString(),
    });

    if (error) {
      return { ok: false, message: "Failed to persist store settings." };
    }

    await supabaseAdmin.from("audit_logs").insert({
      actor_user_id: actor.userId,
      actor_role: actor.role,
      action: "store_settings.update",
      entity_type: "store_settings",
      entity_id: "1",
      metadata: {
        storeName: parsed.data.storeName,
        reservationTimeoutMinutes: parsed.data.reservationTimeoutMinutes,
      },
    });
  }

  recordAuditLog({
    actorUserId: actor.userId,
    actorRole: actor.role,
    action: "store_settings.update",
    entityType: "store_settings",
    entityId: "1",
    metadata: { storeName: parsed.data.storeName },
  });

  revalidatePath("/admin/settings");
  return { ok: true, message: "Store settings updated." };
}
