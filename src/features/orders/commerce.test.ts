import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("server-only", () => ({}));

import {
  createCheckoutOrder,
  getAuthorizedOrder,
  getAvailableStockForProduct,
  processOrderPaymentOutcome,
  resetCommerceMemoryStoreForTests,
} from "./service";
import {
  getPaymentGatewayAdapter,
  MidtransPaymentAdapter,
  SandboxPaymentAdapter,
  signMidtransNotification,
  signSandboxWebhook,
} from "@/features/payments/adapter";
import { getShippingQuotesForCountry } from "@/features/shipping/adapter";

const BASE_CHECKOUT_INPUT = {
  idempotencyKey: "idem-key-0001-abcdef",
  customerName: "Deny Alamsyah",
  email: "deny@example.com",
  phone: "+628123456789",
  addressLine1: "Jl. Kemang Raya No. 10",
  city: "Jakarta Selatan",
  stateProvince: "DKI Jakarta",
  postalCode: "12730",
  countryCode: "ID",
  shippingMethodCode: "REG_ID",
  items: [{ productId: "kp666-001", quantity: 1 }],
};

describe("Phase 4 commerce integrity & anti-double-transaction tests", () => {
  beforeEach(() => {
    resetCommerceMemoryStoreForTests();
  });

  it("prevents duplicate order creation when the same idempotencyKey is retried", async () => {
    const first = await createCheckoutOrder(BASE_CHECKOUT_INPUT);
    const second = await createCheckoutOrder(BASE_CHECKOUT_INPUT);

    expect(first.reusedIdempotentOrder).toBe(false);
    expect(second.reusedIdempotentOrder).toBe(true);
    expect(second.order.orderNumber).toBe(first.order.orderNumber);
    expect(getAvailableStockForProduct("kp666-001")).toBe(0);
  });

  it("prevents overselling a 1-of-1 cassette to a second buyer while reserved", async () => {
    await createCheckoutOrder(BASE_CHECKOUT_INPUT);

    await expect(
      createCheckoutOrder({
        ...BASE_CHECKOUT_INPUT,
        idempotencyKey: "idem-key-0002-different",
        email: "otherbuyer@example.com",
      })
    ).rejects.toThrow("INSUFFICIENT_STOCK:KP666-ALT-001");
  });

  it("releases reserved stock automatically after 15-minute reservation TTL expires", async () => {
    const startMs = Date.UTC(2026, 11, 17, 10, 0, 0);
    await createCheckoutOrder(BASE_CHECKOUT_INPUT, { nowMs: startMs });
    expect(getAvailableStockForProduct("kp666-001", startMs)).toBe(0);

    const after16Min = startMs + 16 * 60 * 1000;
    expect(getAvailableStockForProduct("kp666-001", after16Min)).toBe(1);
  });

  it("deduplicates duplicate payment webhooks and handles failed payment stock release", async () => {
    const created = await createCheckoutOrder(BASE_CHECKOUT_INPUT);
    const firstWebhook = processOrderPaymentOutcome({
      provider: "sandbox",
      eventId: "evt-123",
      orderNumber: created.order.orderNumber,
      outcome: "paid",
    });
    const duplicateWebhook = processOrderPaymentOutcome({
      provider: "sandbox",
      eventId: "evt-123",
      orderNumber: created.order.orderNumber,
      outcome: "paid",
    });

    expect(firstWebhook.status).toBe("processed");
    expect(duplicateWebhook.status).toBe("duplicate_ignored");
    expect(created.order.orderStatus).toBe("paid");
    expect(getAvailableStockForProduct("kp666-001")).toBe(0);

    // Failed payment on another tape releases stock back to 1
    const secondOrder = await createCheckoutOrder({
      ...BASE_CHECKOUT_INPUT,
      idempotencyKey: "idem-key-0003-failcase",
      items: [{ productId: "kp666-002", quantity: 1 }],
    });
    expect(getAvailableStockForProduct("kp666-002")).toBe(0);
    processOrderPaymentOutcome({
      provider: "sandbox",
      eventId: "evt-fail-1",
      orderNumber: secondOrder.order.orderNumber,
      outcome: "failed",
    });
    expect(secondOrder.order.orderStatus).toBe("cancelled");
    expect(getAvailableStockForProduct("kp666-002")).toBe(1);
  });

  it("verifies webhook HMAC signatures and guest order access tokens", async () => {
    const adapter = new SandboxPaymentAdapter("test-secret");
    const rawBody = JSON.stringify({
      eventId: "evt-sig-1",
      orderNumber: "KP666-2026-123456",
      outcome: "paid",
    });
    const validSig = signSandboxWebhook(rawBody, "test-secret");
    expect(adapter.verifyWebhookSignature(rawBody, validSig)).toBe(true);
    expect(adapter.verifyWebhookSignature(rawBody, "tampered-sig")).toBe(false);

    const created = await createCheckoutOrder(BASE_CHECKOUT_INPUT);
    expect(
      getAuthorizedOrder({
        orderNumber: created.order.orderNumber,
        guestToken: "wrong-token",
      })
    ).toBeNull();
    expect(
      getAuthorizedOrder({
        orderNumber: created.order.orderNumber,
        guestToken: created.guestToken,
      })?.orderNumber
    ).toBe(created.order.orderNumber);
  });

  it("rejects unsupported shipping countries instead of inventing rates", () => {
    expect(getShippingQuotesForCountry("ID")).toHaveLength(1);
    expect(getShippingQuotesForCountry("JP")).toHaveLength(1);
    expect(getShippingQuotesForCountry("ZZ")).toHaveLength(0);
  });

  it("blocks late 'paid' webhook after 15-min expiration so a 1-of-1 cassette cannot be double-sold", async () => {
    const t0 = Date.UTC(2026, 11, 18, 10, 0, 0);
    const buyerA = await createCheckoutOrder(BASE_CHECKOUT_INPUT, { nowMs: t0 });

    const t17 = t0 + 17 * 60 * 1000;
    const buyerB = await createCheckoutOrder(
      {
        ...BASE_CHECKOUT_INPUT,
        idempotencyKey: "idem-key-buyer-b-0001",
        email: "buyerb@example.com",
      },
      { nowMs: t17 }
    );

    const lateOutcome = processOrderPaymentOutcome({
      provider: "sandbox",
      eventId: "evt-late-a",
      orderNumber: buyerA.order.orderNumber,
      outcome: "paid",
      nowMs: t17,
    });
    const buyerBOutcome = processOrderPaymentOutcome({
      provider: "sandbox",
      eventId: "evt-pay-b",
      orderNumber: buyerB.order.orderNumber,
      outcome: "paid",
      nowMs: t17,
    });

    expect(lateOutcome.status).toBe("expired_oversell_conflict");
    expect(buyerA.order.paymentStatus).toBe("expired");
    expect(buyerA.order.orderStatus).toBe("cancelled");
    expect(buyerBOutcome.status).toBe("processed");
    expect(buyerB.order.paymentStatus).toBe("paid");
  });

  it("rejects refund on unpaid order and requires inspection before restocking paid refund", async () => {
    const pendingOrder = await createCheckoutOrder(BASE_CHECKOUT_INPUT);
    const pendingRefund = processOrderPaymentOutcome({
      provider: "sandbox",
      eventId: "evt-refund-pending",
      orderNumber: pendingOrder.order.orderNumber,
      outcome: "refunded",
    });
    expect(pendingRefund.status).toBe("invalid_transition");
    expect(pendingOrder.order.paymentStatus).toBe("pending");

    processOrderPaymentOutcome({
      provider: "sandbox",
      eventId: "evt-paid-ok",
      orderNumber: pendingOrder.order.orderNumber,
      outcome: "paid",
    });
    const paidRefund = processOrderPaymentOutcome({
      provider: "sandbox",
      eventId: "evt-refund-paid",
      orderNumber: pendingOrder.order.orderNumber,
      outcome: "refunded",
    });
    expect(paidRefund.status).toBe("processed");
    expect(pendingOrder.order.paymentStatus).toBe("refunded");
    expect(pendingOrder.order.restockPendingInspection).toBe(true);
    expect(getAvailableStockForProduct("kp666-001")).toBe(0);
  });

  it("rejects reusing the same idempotencyKey with a different cart payload", async () => {
    await createCheckoutOrder(BASE_CHECKOUT_INPUT);
    await expect(
      createCheckoutOrder({
        ...BASE_CHECKOUT_INPUT,
        items: [{ productId: "kp666-002", quantity: 1 }],
      })
    ).rejects.toThrow("IDEMPOTENCY_CONFLICT");
  });

  it("blocks duplicate productId line-item bypass for a 1-of-1 cassette", async () => {
    await expect(
      createCheckoutOrder({
        ...BASE_CHECKOUT_INPUT,
        idempotencyKey: "idem-key-dup-line-0001",
        items: [
          { productId: "kp666-001", quantity: 1 },
          { productId: "kp666-001", quantity: 1 },
        ],
      })
    ).rejects.toThrow("INSUFFICIENT_STOCK:KP666-ALT-001");
    expect(getAvailableStockForProduct("kp666-001")).toBe(1);
  });

  it("refuses empty webhook secrets and unconfigured payment providers", () => {
    const emptySecretAdapter = new SandboxPaymentAdapter("");
    const body = JSON.stringify({ eventId: "e1", orderNumber: "KP666-1", outcome: "paid" });
    const forgedSig = signSandboxWebhook(body, "kp666-dev-sandbox-secret");
    expect(emptySecretAdapter.verifyWebhookSignature(body, forgedSig)).toBe(false);

    expect(() => getPaymentGatewayAdapter("unknown_gw", "some-secret")).toThrow(
      "UNSUPPORTED_PAYMENT_PROVIDER:unknown_gw"
    );
  });

  it("verifies Midtrans SHA-512 webhook signatures and maps transaction statuses safely", () => {
    const serverKey = "SB-Mid-server-test-key-123";
    const adapter = new MidtransPaymentAdapter({
      serverKey,
      isProduction: false,
    });

    const validSig = signMidtransNotification({
      orderId: "KP666-2026-555555",
      statusCode: "200",
      grossAmount: "250000.00",
      serverKey,
    });

    const validPayload = {
      order_id: "KP666-2026-555555",
      transaction_id: "mt-tx-001",
      status_code: "200",
      gross_amount: "250000.00",
      transaction_status: "settlement",
      signature_key: validSig,
    };

    expect(
      adapter.verifyWebhookSignature(JSON.stringify(validPayload), null)
    ).toBe(true);

    // Tampered gross_amount must fail signature check
    expect(
      adapter.verifyWebhookSignature(
        JSON.stringify({ ...validPayload, gross_amount: "100.00" }),
        null
      )
    ).toBe(false);

    // Empty server key must always fail closed
    const unconfigured = new MidtransPaymentAdapter({ serverKey: "" });
    expect(
      unconfigured.verifyWebhookSignature(JSON.stringify(validPayload), null)
    ).toBe(false);

    // Status mapping checks
    expect(adapter.parseWebhookEvent(validPayload).outcome).toBe("paid");
    expect(
      adapter.parseWebhookEvent({
        ...validPayload,
        transaction_status: "capture",
        fraud_status: "accept",
      }).outcome
    ).toBe("paid");
    expect(
      adapter.parseWebhookEvent({
        ...validPayload,
        transaction_status: "capture",
        fraud_status: "deny",
      }).outcome
    ).toBe("failed");
    expect(
      adapter.parseWebhookEvent({
        ...validPayload,
        transaction_status: "expire",
      }).outcome
    ).toBe("expired");
    expect(
      adapter.parseWebhookEvent({
        ...validPayload,
        transaction_status: "refund",
      }).outcome
    ).toBe("refunded");
  });
});
