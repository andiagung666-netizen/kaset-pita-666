import "server-only";
import { randomInt } from "node:crypto";
import { z } from "zod";
import { SAMPLE_CASSETTES } from "@/features/catalog/sample-catalog";
import { getCatalogProducts } from "@/features/catalog/queries";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { resolveShippingQuote } from "@/features/shipping/adapter";
import {
  getPaymentGatewayAdapter,
  type PaymentEventOutcome,
  type PaymentSessionResponse,
} from "@/features/payments/adapter";
import {
  generateGuestAccessToken,
  verifyGuestAccessToken,
} from "@/lib/security/guest-token";
import { getServerEnv } from "@/lib/env";

export const checkoutRequestSchema = z.object({
  idempotencyKey: z.string().trim().min(10).max(120),
  customerName: z.string().trim().min(2).max(120),
  email: z.string().trim().email(),
  phone: z.string().trim().min(6).max(30),
  addressLine1: z.string().trim().min(5).max(200),
  city: z.string().trim().min(2).max(100),
  stateProvince: z.string().trim().min(2).max(100),
  postalCode: z.string().trim().min(3).max(20),
  countryCode: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z]{2}$/),
  shippingMethodCode: z.string().trim().min(2).max(40),
  items: z
    .array(
      z.object({
        productId: z.string().trim().min(1),
        quantity: z.number().int().min(1).max(10),
      })
    )
    .min(1, "Cart cannot be empty"),
});

export type CheckoutRequestInput = z.infer<typeof checkoutRequestSchema>;

export type OrderStatus =
  | "pending_payment"
  | "paid"
  | "processing"
  | "shipped"
  | "delivered"
  | "cancelled"
  | "refunded";

export type PaymentStatus =
  | "pending"
  | "paid"
  | "failed"
  | "expired"
  | "refunded";

export interface StoredOrderRecord {
  orderNumber: string;
  idempotencyKey: string;
  userId: string | null;
  guestEmail: string;
  guestAccessTokenHash: string;
  customerName: string;
  customerPhone: string;
  shippingAddress: {
    addressLine1: string;
    city: string;
    stateProvince: string;
    postalCode: string;
    countryCode: string;
  };
  shippingMethodCode: string;
  subtotalIdr: number;
  shippingFeeIdr: number;
  totalIdr: number;
  currency: "IDR";
  orderStatus: OrderStatus;
  paymentStatus: PaymentStatus;
  cartFingerprint: string;
  restockPendingInspection?: boolean;
  reservationExpiresAtIso: string;
  paymentSession: PaymentSessionResponse;
  items: Array<{
    productId: string;
    sku: string;
    artistName: string;
    albumTitle: string;
    unitPriceIdr: number;
    quantity: number;
  }>;
  createdAtIso: string;
}

interface ReservationEntry {
  orderNumber: string;
  productId: string;
  quantity: number;
  status: "active" | "confirmed" | "released" | "expired";
  expiresAtMs: number;
}

// Server-side shared in-memory store for local/sandbox execution when
// hosted Supabase .env.local credentials are not yet configured.
// Attached to globalThis so Next.js Route Handlers and Server Component pages
// share the same state within the Node process.
interface CommerceMemoryStore {
  ordersByNumber: Map<string, StoredOrderRecord>;
  orderNumberByIdempotency: Map<string, string>;
  reservationsByProduct: Map<string, ReservationEntry>;
  soldQuantityByProduct: Map<string, number>;
  knownProductBaseStock: Map<string, number>;
  processedWebhookKeys: Set<string>;
}

const globalForCommerce = globalThis as typeof globalThis & {
  __kp666CommerceStore?: CommerceMemoryStore;
};

const commerceStore: CommerceMemoryStore =
  globalForCommerce.__kp666CommerceStore ??
  (globalForCommerce.__kp666CommerceStore = {
    ordersByNumber: new Map<string, StoredOrderRecord>(),
    orderNumberByIdempotency: new Map<string, string>(),
    reservationsByProduct: new Map<string, ReservationEntry>(),
    soldQuantityByProduct: new Map<string, number>(),
    knownProductBaseStock: new Map<string, number>(),
    processedWebhookKeys: new Set<string>(),
  });

const {
  ordersByNumber,
  orderNumberByIdempotency,
  reservationsByProduct,
  soldQuantityByProduct,
  knownProductBaseStock,
  processedWebhookKeys,
} = commerceStore;

function buildCartFingerprint(input: CheckoutRequestInput): string {
  const normalizedItems = [...input.items]
    .sort((a, b) => a.productId.localeCompare(b.productId))
    .map((item) => `${item.productId}:${item.quantity}`)
    .join(",");
  return `${input.countryCode}|${input.shippingMethodCode}|${normalizedItems}`;
}

export function resetCommerceMemoryStoreForTests() {
  ordersByNumber.clear();
  orderNumberByIdempotency.clear();
  reservationsByProduct.clear();
  soldQuantityByProduct.clear();
  knownProductBaseStock.clear();
  processedWebhookKeys.clear();
}

export function releaseExpiredInMemoryReservations(nowMs = Date.now()): number {
  let released = 0;
  for (const [productId, res] of reservationsByProduct.entries()) {
    if (res.status === "active" && res.expiresAtMs <= nowMs) {
      res.status = "expired";
      reservationsByProduct.delete(productId);
      const order = ordersByNumber.get(res.orderNumber);
      if (order && order.orderStatus === "pending_payment") {
        order.orderStatus = "cancelled";
        order.paymentStatus = "expired";
      }
      released += 1;
    }
  }
  return released;
}

export function getAvailableStockForProduct(
  productId: string,
  nowMs = Date.now()
): number {
  releaseExpiredInMemoryReservations(nowMs);
  const sampleProduct = SAMPLE_CASSETTES.find((p) => p.id === productId);
  const baseStock =
    knownProductBaseStock.get(productId) ?? sampleProduct?.stockQuantity;
  if (baseStock === undefined) return 0;

  const sold = soldQuantityByProduct.get(productId) ?? 0;
  const activeRes = reservationsByProduct.get(productId);
  const reserved = activeRes && activeRes.status === "active" ? activeRes.quantity : 0;
  return Math.max(0, baseStock - sold - reserved);
}

export async function createCheckoutOrder(
  input: CheckoutRequestInput,
  options: { userId?: string | null; nowMs?: number } = {}
): Promise<{
  order: StoredOrderRecord;
  guestToken: string | null;
  reusedIdempotentOrder: boolean;
}> {
  const nowMs = options.nowMs ?? Date.now();
  releaseExpiredInMemoryReservations(nowMs);

  // 1. Idempotency check: prevent duplicate order creation on retry/double-click
  //    and reject reuse of the same key with a different cart payload.
  const cartFingerprint = buildCartFingerprint(input);
  const existingOrderNumber = orderNumberByIdempotency.get(input.idempotencyKey);
  if (existingOrderNumber) {
    const existing = ordersByNumber.get(existingOrderNumber);
    if (existing) {
      if (existing.cartFingerprint !== cartFingerprint) {
        throw new Error("IDEMPOTENCY_CONFLICT");
      }
      return {
        order: existing,
        guestToken: null,
        reusedIdempotentOrder: true,
      };
    }
  }

  // 2. Validate shipping country & rate (never invent rates)
  const quote = resolveShippingQuote(
    input.countryCode,
    input.shippingMethodCode
  );
  if (!quote) {
    throw new Error("UNSUPPORTED_SHIPPING_DESTINATION");
  }

  // 3. Aggregate duplicate productIds first so an attacker cannot bypass
  //    1-of-1 stock limits by repeating the same productId in items[].
  const aggregatedQtyByProduct = new Map<string, number>();
  for (const reqItem of input.items) {
    aggregatedQtyByProduct.set(
      reqItem.productId,
      (aggregatedQtyByProduct.get(reqItem.productId) ?? 0) + reqItem.quantity
    );
  }

  // Load merged live Supabase + sample catalog so newly uploaded products work at checkout
  const allCatalogProducts = await getCatalogProducts();
  for (const p of allCatalogProducts) {
    knownProductBaseStock.set(p.id, p.stockQuantity);
  }

  // Validate all requested items & authoritative server prices before mutating
  let subtotalIdr = 0;
  const resolvedItems: StoredOrderRecord["items"] = [];

  for (const [productId, totalQuantity] of aggregatedQtyByProduct.entries()) {
    const product = allCatalogProducts.find((p) => p.id === productId);
    if (!product) {
      throw new Error("PRODUCT_NOT_FOUND");
    }
    const available = getAvailableStockForProduct(product.id, nowMs);
    if (available < totalQuantity) {
      throw new Error(`INSUFFICIENT_STOCK:${product.sku}`);
    }

    subtotalIdr += product.sellingPriceIdr * totalQuantity;
    resolvedItems.push({
      productId: product.id,
      sku: product.sku,
      artistName: product.artistName,
      albumTitle: product.albumTitle,
      unitPriceIdr: product.sellingPriceIdr,
      quantity: totalQuantity,
    });
  }

  const serverEnv = getServerEnv();
  const ttlMs = serverEnv.INVENTORY_RESERVATION_TIMEOUT_MINUTES * 60 * 1000;
  const expiresAtIso = new Date(nowMs + ttlMs).toISOString();
  const orderNumber = `KP666-${new Date(nowMs).getFullYear()}-${String(
    randomInt(100000, 999999)
  )}`;

  const { rawToken, tokenHash } = generateGuestAccessToken();
  const totalIdr = subtotalIdr + quote.rateIdr;

  const gateway = getPaymentGatewayAdapter(
    serverEnv.PAYMENT_GATEWAY_PROVIDER,
    {
      webhookSecret: serverEnv.PAYMENT_WEBHOOK_SECRET,
      midtransServerKey: serverEnv.MIDTRANS_SERVER_KEY,
      midtransIsProduction: serverEnv.MIDTRANS_IS_PRODUCTION,
    }
  );
  const finishUrl = `${serverEnv.NEXT_PUBLIC_SITE_URL.replace(/\/+$/, "")}/order/${orderNumber}?token=${encodeURIComponent(rawToken)}`;
  const paymentSession = await gateway.createSession({
    orderNumber,
    amountIdr: totalIdr,
    idempotencyKey: input.idempotencyKey,
    expiresAtIso,
    customerName: input.customerName,
    customerEmail: input.email,
    customerPhone: input.phone,
    finishUrl,
    reservationTimeoutMinutes: serverEnv.INVENTORY_RESERVATION_TIMEOUT_MINUTES,
  });

  // 4. Commit reservation + order atomically
  for (const item of resolvedItems) {
    reservationsByProduct.set(item.productId, {
      orderNumber,
      productId: item.productId,
      quantity: item.quantity,
      status: "active",
      expiresAtMs: nowMs + ttlMs,
    });
  }

  const record: StoredOrderRecord = {
    orderNumber,
    idempotencyKey: input.idempotencyKey,
    userId: options.userId ?? null,
    guestEmail: input.email,
    guestAccessTokenHash: tokenHash,
    customerName: input.customerName,
    customerPhone: input.phone,
    shippingAddress: {
      addressLine1: input.addressLine1,
      city: input.city,
      stateProvince: input.stateProvince,
      postalCode: input.postalCode,
      countryCode: input.countryCode,
    },
    shippingMethodCode: quote.methodCode,
    subtotalIdr,
    shippingFeeIdr: quote.rateIdr,
    totalIdr,
    currency: "IDR",
    orderStatus: "pending_payment",
    paymentStatus: "pending",
    cartFingerprint,
    reservationExpiresAtIso: expiresAtIso,
    paymentSession,
    items: resolvedItems,
    createdAtIso: new Date(nowMs).toISOString(),
  };

  ordersByNumber.set(orderNumber, record);
  orderNumberByIdempotency.set(input.idempotencyKey, orderNumber);

  // Persist order snapshot to Supabase `orders` when configured so Customer & Admin dashboards see live orders
  const supabaseAdmin = createSupabaseAdminClient();
  if (supabaseAdmin) {
    try {
      await supabaseAdmin.from("orders").insert({
        order_number: record.orderNumber,
        idempotency_key: record.idempotencyKey,
        user_id: record.userId,
        guest_email: record.guestEmail,
        guest_access_token_hash: record.guestAccessTokenHash,
        customer_name: record.customerName,
        customer_phone: record.customerPhone,
        shipping_address_snapshot: record.shippingAddress,
        subtotal_idr: record.subtotalIdr,
        shipping_fee_idr: record.shippingFeeIdr,
        total_idr: record.totalIdr,
        currency: "IDR",
        order_status: record.orderStatus,
        payment_status: record.paymentStatus,
      });
    } catch {
      // Non-fatal in sandbox/local fallback mode
    }
  }

  return {
    order: record,
    guestToken: rawToken,
    reusedIdempotentOrder: false,
  };
}

export function processOrderPaymentOutcome(params: {
  provider: string;
  eventId: string;
  orderNumber: string;
  outcome: PaymentEventOutcome;
  nowMs?: number;
}): {
  status:
    | "processed"
    | "duplicate_ignored"
    | "order_not_found"
    | "expired_oversell_conflict"
    | "invalid_transition";
} {
  releaseExpiredInMemoryReservations(params.nowMs ?? Date.now());

  const dedupeKey = `${params.provider}:${params.eventId}`;
  if (processedWebhookKeys.has(dedupeKey)) {
    return { status: "duplicate_ignored" };
  }

  const order = ordersByNumber.get(params.orderNumber);
  if (!order) {
    return { status: "order_not_found" };
  }

  processedWebhookKeys.add(dedupeKey);

  if (params.outcome === "paid") {
    if (order.paymentStatus === "paid") {
      return { status: "duplicate_ignored" };
    }
    if (
      order.orderStatus === "cancelled" ||
      order.paymentStatus === "expired" ||
      order.paymentStatus === "failed" ||
      order.paymentStatus === "refunded"
    ) {
      // Reservation already expired or order was cancelled: never double-sell
      // a 1-of-1 cassette on a late payment webhook. Flag for refund handling.
      return { status: "expired_oversell_conflict" };
    }

    order.paymentStatus = "paid";
    order.orderStatus = "paid";
    for (const item of order.items) {
      const res = reservationsByProduct.get(item.productId);
      if (res && res.orderNumber === order.orderNumber) {
        res.status = "confirmed";
        reservationsByProduct.delete(item.productId);
      }
      soldQuantityByProduct.set(
        item.productId,
        (soldQuantityByProduct.get(item.productId) ?? 0) + item.quantity
      );
    }
  } else if (params.outcome === "failed" || params.outcome === "expired") {
    if (order.paymentStatus === "paid") {
      // Never downgrade an already-paid order from a late failed/expired webhook
      return { status: "duplicate_ignored" };
    }
    order.paymentStatus = params.outcome;
    order.orderStatus = "cancelled";
    for (const item of order.items) {
      const res = reservationsByProduct.get(item.productId);
      if (res && res.orderNumber === order.orderNumber) {
        res.status = "released";
        reservationsByProduct.delete(item.productId);
      }
    }
  } else if (params.outcome === "refunded") {
    if (order.paymentStatus !== "paid") {
      // Cannot refund an order that was never paid
      return { status: "invalid_transition" };
    }
    order.paymentStatus = "refunded";
    order.orderStatus = "refunded";
    // Secondhand cassettes require physical return & inspection before restocking;
    // do not automatically return the unit to live inventory on refund.
    order.restockPendingInspection = true;
  } else if (params.outcome === "pending") {
    return { status: "duplicate_ignored" };
  }

  return { status: "processed" };
}

export function updateOrderFulfillmentStatusInMemory(
  orderNumber: string,
  orderStatus: OrderStatus
): boolean {
  const order = ordersByNumber.get(orderNumber);
  if (!order) return false;
  order.orderStatus = orderStatus;
  return true;
}

export function getAuthorizedOrder(params: {
  orderNumber: string;
  userId?: string | null;
  guestToken?: string | null;
}): StoredOrderRecord | null {
  const order = ordersByNumber.get(params.orderNumber);
  if (!order) return null;

  if (params.userId && order.userId && params.userId === order.userId) {
    return order;
  }

  if (verifyGuestAccessToken(params.guestToken, order.guestAccessTokenHash)) {
    return order;
  }

  return null;
}
