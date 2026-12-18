import "server-only";
import { createHash, createHmac, timingSafeEqual } from "node:crypto";

export type PaymentEventOutcome =
  | "paid"
  | "failed"
  | "expired"
  | "refunded"
  | "pending";

export interface PaymentSessionRequest {
  orderNumber: string;
  amountIdr: number;
  idempotencyKey: string;
  expiresAtIso: string;
  customerName?: string;
  customerEmail?: string;
  customerPhone?: string;
  finishUrl?: string;
  reservationTimeoutMinutes?: number;
}

export interface PaymentSessionResponse {
  provider: string;
  providerReference: string;
  paymentUrl: string;
  expiresAtIso: string;
}

export interface VerifiedWebhookEvent {
  provider: string;
  eventId: string;
  orderNumber: string;
  providerReference: string;
  outcome: PaymentEventOutcome;
  rawPayload: Record<string, unknown>;
}

export interface PaymentGatewayAdapter {
  readonly providerName: string;
  createSession(req: PaymentSessionRequest): Promise<PaymentSessionResponse>;
  verifyWebhookSignature(rawBody: string, signatureHeader: string | null): boolean;
  parseWebhookEvent(payload: Record<string, unknown>): VerifiedWebhookEvent;
}

export function signSandboxWebhook(rawBody: string, secret: string): string {
  return createHmac("sha256", secret).update(rawBody, "utf8").digest("hex");
}

export class SandboxPaymentAdapter implements PaymentGatewayAdapter {
  readonly providerName = "sandbox";
  private readonly webhookSecret: string;

  constructor(webhookSecret: string) {
    this.webhookSecret = webhookSecret.trim();
  }

  async createSession(
    req: PaymentSessionRequest
  ): Promise<PaymentSessionResponse> {
    const providerReference = `SBX-${req.orderNumber}`;
    return {
      provider: this.providerName,
      providerReference,
      paymentUrl: `/order/${req.orderNumber}?sandbox=1`,
      expiresAtIso: req.expiresAtIso,
    };
  }

  verifyWebhookSignature(
    rawBody: string,
    signatureHeader: string | null
  ): boolean {
    if (!this.webhookSecret || !signatureHeader) return false;
    const expected = signSandboxWebhook(rawBody, this.webhookSecret);
    const a = Buffer.from(signatureHeader.trim(), "utf8");
    const b = Buffer.from(expected, "utf8");
    if (a.length !== b.length) return false;
    return timingSafeEqual(a, b);
  }

  parseWebhookEvent(payload: Record<string, unknown>): VerifiedWebhookEvent {
    const eventId = String(payload.eventId ?? "");
    const orderNumber = String(payload.orderNumber ?? "");
    const providerReference = String(payload.providerReference ?? "");
    const outcome = String(payload.outcome ?? "") as PaymentEventOutcome;

    if (
      !eventId ||
      !orderNumber ||
      !["paid", "failed", "expired", "refunded"].includes(outcome)
    ) {
      throw new Error("INVALID_WEBHOOK_PAYLOAD");
    }

    return {
      provider: this.providerName,
      eventId,
      orderNumber,
      providerReference,
      outcome,
      rawPayload: payload,
    };
  }
}

export function signMidtransNotification(params: {
  orderId: string;
  statusCode: string;
  grossAmount: string;
  serverKey: string;
}): string {
  return createHash("sha512")
    .update(
      `${params.orderId}${params.statusCode}${params.grossAmount}${params.serverKey}`,
      "utf8"
    )
    .digest("hex");
}

export class MidtransPaymentAdapter implements PaymentGatewayAdapter {
  readonly providerName = "midtrans";
  private readonly serverKey: string;
  private readonly isProduction: boolean;

  constructor(options: { serverKey: string; isProduction?: boolean }) {
    this.serverKey = options.serverKey.trim();
    this.isProduction = Boolean(options.isProduction);
  }

  private get snapApiBaseUrl(): string {
    return this.isProduction
      ? "https://app.midtrans.com"
      : "https://app.sandbox.midtrans.com";
  }

  async createSession(
    req: PaymentSessionRequest
  ): Promise<PaymentSessionResponse> {
    if (!this.serverKey) {
      throw new Error("MIDTRANS_SERVER_KEY_NOT_CONFIGURED");
    }

    const authHeader = `Basic ${Buffer.from(`${this.serverKey}:`).toString("base64")}`;
    const response = await fetch(`${this.snapApiBaseUrl}/snap/v1/transactions`, {
      method: "POST",
      headers: {
        Accept: "application/json",
        "Content-Type": "application/json",
        Authorization: authHeader,
      },
      body: JSON.stringify({
        transaction_details: {
          order_id: req.orderNumber,
          gross_amount: Math.round(req.amountIdr),
        },
        expiry: {
          unit: "minutes",
          duration: req.reservationTimeoutMinutes ?? 15,
        },
        customer_details: {
          first_name: req.customerName || "Customer",
          email: req.customerEmail || undefined,
          phone: req.customerPhone || undefined,
        },
        callbacks: req.finishUrl ? { finish: req.finishUrl } : undefined,
      }),
    });

    if (!response.ok) {
      throw new Error(`MIDTRANS_SESSION_FAILED:${response.status}`);
    }

    const data = (await response.json()) as {
      token?: string;
      redirect_url?: string;
    };

    if (!data.token || !data.redirect_url) {
      throw new Error("MIDTRANS_INVALID_SESSION_RESPONSE");
    }

    return {
      provider: this.providerName,
      providerReference: data.token,
      paymentUrl: data.redirect_url,
      expiresAtIso: req.expiresAtIso,
    };
  }

  verifyWebhookSignature(
    rawBody: string,
    _signatureHeader: string | null
  ): boolean {
    if (!this.serverKey) return false;

    let payload: Record<string, unknown>;
    try {
      payload = JSON.parse(rawBody) as Record<string, unknown>;
    } catch {
      return false;
    }

    const orderId = String(payload.order_id ?? "");
    const statusCode = String(payload.status_code ?? "");
    const grossAmount = String(payload.gross_amount ?? "");
    const signatureKey = String(payload.signature_key ?? "").trim();

    if (!orderId || !statusCode || !grossAmount || !signatureKey) {
      return false;
    }

    const expected = signMidtransNotification({
      orderId,
      statusCode,
      grossAmount,
      serverKey: this.serverKey,
    });

    const a = Buffer.from(signatureKey.toLowerCase(), "utf8");
    const b = Buffer.from(expected.toLowerCase(), "utf8");
    if (a.length !== b.length) return false;
    return timingSafeEqual(a, b);
  }

  parseWebhookEvent(payload: Record<string, unknown>): VerifiedWebhookEvent {
    const orderNumber = String(payload.order_id ?? "");
    const transactionId = String(payload.transaction_id ?? "");
    const statusCode = String(payload.status_code ?? "");
    const transactionStatus = String(payload.transaction_status ?? "").toLowerCase();
    const fraudStatus = String(payload.fraud_status ?? "").toLowerCase();

    if (!orderNumber || !transactionStatus) {
      throw new Error("INVALID_MIDTRANS_WEBHOOK_PAYLOAD");
    }

    let outcome: PaymentEventOutcome;
    if (transactionStatus === "settlement") {
      outcome = "paid";
    } else if (transactionStatus === "capture") {
      if (fraudStatus === "deny") {
        outcome = "failed";
      } else if (fraudStatus === "challenge") {
        outcome = "pending";
      } else {
        outcome = "paid";
      }
    } else if (transactionStatus === "expire") {
      outcome = "expired";
    } else if (transactionStatus === "cancel" || transactionStatus === "deny") {
      outcome = "failed";
    } else if (
      transactionStatus === "refund" ||
      transactionStatus === "partial_refund" ||
      transactionStatus === "chargeback"
    ) {
      outcome = "refunded";
    } else if (transactionStatus === "pending") {
      outcome = "pending";
    } else {
      throw new Error(`UNHANDLED_MIDTRANS_STATUS:${transactionStatus}`);
    }

    const eventId = `${orderNumber}:${transactionId || "tx"}:${transactionStatus}:${statusCode}`;

    return {
      provider: this.providerName,
      eventId,
      orderNumber,
      providerReference: transactionId || orderNumber,
      outcome,
      rawPayload: payload,
    };
  }
}

export function getPaymentGatewayAdapter(
  provider: string,
  options:
    | string
    | {
        webhookSecret?: string;
        midtransServerKey?: string;
        midtransIsProduction?: boolean;
      }
): PaymentGatewayAdapter {
  const opts =
    typeof options === "string" ? { webhookSecret: options } : options;

  if (provider === "sandbox") {
    return new SandboxPaymentAdapter(opts.webhookSecret ?? "");
  }

  if (provider === "midtrans") {
    return new MidtransPaymentAdapter({
      serverKey: opts.midtransServerKey ?? "",
      isProduction: opts.midtransIsProduction ?? false,
    });
  }

  throw new Error(`UNSUPPORTED_PAYMENT_PROVIDER:${provider}`);
}
