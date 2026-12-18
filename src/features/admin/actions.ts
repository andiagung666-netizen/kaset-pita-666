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

export interface AdminActionResult {
  ok: boolean;
  message: string;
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

  const supabaseAdmin = createSupabaseAdminClient();
  if (supabaseAdmin) {
    const { data, error } = await supabaseAdmin
      .from("products")
      .insert({
        sku: parsed.data.sku,
        slug: parsed.data.slug,
        album_title: parsed.data.albumTitle,
        artist_name: parsed.data.artistName,
        release_year: parsed.data.releaseYear,
        record_label: parsed.data.recordLabel,
        country_of_origin: parsed.data.countryOfOrigin,
        cassette_grade: parsed.data.cassetteGrade,
        tape_grade: parsed.data.tapeGrade,
        jcard_grade: parsed.data.jcardGrade,
        case_grade: parsed.data.caseGrade,
        playback_test_status: parsed.data.playbackTestStatus,
        playback_test_notes_en: parsed.data.playbackTestNotes,
        physical_defects_en: parsed.data.physicalDefects,
        selling_price_idr: parsed.data.sellingPriceIdr,
        publication_status: "published",
        published_at: new Date().toISOString(),
      })
      .select("id")
      .single();

    if (error) {
      return { ok: false, message: "Database insert failed for product." };
    }

    if (parsedTracks.length > 0) {
      await supabaseAdmin.from("product_tracks").insert(
        parsedTracks.map((tr, idx) => ({
          product_id: data.id,
          side: tr.side,
          track_number: tr.trackNumber,
          title: tr.title,
          duration: tr.duration ?? null,
          preview_audio_url: tr.previewAudioUrl ?? null,
          sort_order: idx,
        }))
      );
    }

    // Create initial inventory unit record(s) for this secondhand cassette
    await supabaseAdmin.from("inventory_units").insert({
      product_id: data.id,
      unit_sku: parsed.data.sku,
      quantity_total: parsed.data.stockQuantity,
      quantity_available: parsed.data.stockQuantity,
      status: "available",
    });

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
        trackCount: parsedTracks.length,
      },
    });

    recordAuditLog({
      actorUserId: actor.userId,
      actorRole: actor.role,
      action: "product.create",
      entityType: "products",
      entityId: data.id,
      metadata: { sku: parsed.data.sku, trackCount: parsedTracks.length },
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

  revalidatePath("/admin/products");
  return {
    ok: true,
    message: `Product ${parsed.data.sku} saved with ${parsedTracks.length} track(s).`,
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
