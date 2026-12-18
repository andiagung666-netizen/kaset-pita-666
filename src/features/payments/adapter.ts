import "server-only";
import { createHmac, timingSafeEqual } from "node:crypto";

export type PaymentEventOutcome = "paid" | "failed" | "expired" | "refunded";

export interface PaymentSessionRequest {
  orderNumber: string;
  amountIdr: number;
  idempotencyKey: string;
  expiresAtIso: string;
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

export function getPaymentGatewayAdapter(
  provider: string,
  webhookSecret: string
): PaymentGatewayAdapter {
  // Additional production adapters (Midtrans, Xendit, Stripe) plug in here
  // after provider compatibility approval in Phase 7.
  if (provider === "sandbox") {
    return new SandboxPaymentAdapter(webhookSecret);
  }
  throw new Error(`UNSUPPORTED_PAYMENT_PROVIDER:${provider}`);
}
