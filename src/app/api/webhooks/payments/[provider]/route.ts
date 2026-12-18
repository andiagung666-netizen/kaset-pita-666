import { NextResponse } from "next/server";
import { getServerEnv } from "@/lib/env";
import { checkRateLimit, extractClientIp } from "@/lib/security/rate-limit";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { getPaymentGatewayAdapter } from "@/features/payments/adapter";
import { processOrderPaymentOutcome } from "@/features/orders/service";

export async function POST(
  request: Request,
  context: { params: Promise<{ provider: string }> }
) {
  const ip = extractClientIp(request);
  const rl = checkRateLimit(`webhook:${ip}`, 60, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many webhook requests." },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } }
    );
  }

  const { provider } = await context.params;
  const rawBody = await request.text();
  const signature = request.headers.get("x-kp666-signature");
  const serverEnv = getServerEnv();

  if (provider !== serverEnv.PAYMENT_GATEWAY_PROVIDER) {
    return NextResponse.json(
      { error: "Unsupported payment provider" },
      { status: 404 }
    );
  }

  const hasRequiredSecret =
    provider === "midtrans"
      ? Boolean(serverEnv.MIDTRANS_SERVER_KEY.trim())
      : Boolean(serverEnv.PAYMENT_WEBHOOK_SECRET.trim());

  if (!hasRequiredSecret) {
    return NextResponse.json(
      { error: "Payment webhook secret is not configured" },
      { status: 503 }
    );
  }

  let adapter;
  try {
    adapter = getPaymentGatewayAdapter(provider, {
      webhookSecret: serverEnv.PAYMENT_WEBHOOK_SECRET,
      midtransServerKey: serverEnv.MIDTRANS_SERVER_KEY,
      midtransIsProduction: serverEnv.MIDTRANS_IS_PRODUCTION,
    });
  } catch {
    return NextResponse.json(
      { error: "Unsupported payment provider" },
      { status: 404 }
    );
  }

  if (!adapter.verifyWebhookSignature(rawBody, signature)) {
    return NextResponse.json(
      { error: "Invalid webhook signature" },
      { status: 401 }
    );
  }

  try {
    const payload = JSON.parse(rawBody) as Record<string, unknown>;
    const event = adapter.parseWebhookEvent(payload);

    // Record verified webhook event in Supabase audit table when configured
    const supabaseAdmin = createSupabaseAdminClient();
    if (supabaseAdmin) {
      await supabaseAdmin.from("payment_webhook_events").upsert(
        {
          provider: event.provider,
          provider_event_id: event.eventId,
          event_type: event.outcome,
          signature_valid: true,
          payload: event.rawPayload,
          processed_at: new Date().toISOString(),
        },
        { onConflict: "provider,provider_event_id", ignoreDuplicates: true }
      );
    }

    if (event.outcome === "pending") {
      return NextResponse.json(
        { status: "pending_acknowledged" },
        { status: 200 }
      );
    }

    const result = processOrderPaymentOutcome({
      provider: event.provider,
      eventId: event.eventId,
      orderNumber: event.orderNumber,
      outcome: event.outcome,
    });

    if (result.status === "order_not_found") {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    if (
      result.status === "expired_oversell_conflict" ||
      result.status === "invalid_transition"
    ) {
      return NextResponse.json(
        { status: result.status, error: "Order state transition rejected" },
        { status: 409 }
      );
    }

    return NextResponse.json({ status: result.status }, { status: 200 });
  } catch {
    return NextResponse.json(
      { error: "Invalid webhook payload" },
      { status: 400 }
    );
  }
}
