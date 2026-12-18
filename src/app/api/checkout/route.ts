import { NextResponse } from "next/server";
import { getCurrentSessionUser } from "@/lib/auth/guards";
import { checkRateLimit, extractClientIp } from "@/lib/security/rate-limit";
import {
  checkoutRequestSchema,
  createCheckoutOrder,
} from "@/features/orders/service";

export async function POST(request: Request) {
  const ip = extractClientIp(request);
  const rl = checkRateLimit(`checkout:${ip}`, 15, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many checkout requests. Please wait a moment." },
      {
        status: 429,
        headers: { "Retry-After": String(rl.retryAfterSeconds) },
      }
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON request body." },
      { status: 400 }
    );
  }

  try {
    const parsed = checkoutRequestSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Invalid checkout payload" },
        { status: 400 }
      );
    }

    const sessionUser = await getCurrentSessionUser();
    const result = await createCheckoutOrder(parsed.data, {
      userId: sessionUser?.userId ?? null,
    });

    return NextResponse.json(
      {
        orderNumber: result.order.orderNumber,
        guestToken: result.guestToken,
        reusedIdempotentOrder: result.reusedIdempotentOrder,
        totalIdr: result.order.totalIdr,
        reservationExpiresAtIso: result.order.reservationExpiresAtIso,
        paymentSession: result.order.paymentSession,
      },
      { status: 200 }
    );
  } catch (err) {
    const msg = err instanceof Error ? err.message : "CHECKOUT_FAILED";
    if (msg === "IDEMPOTENCY_CONFLICT") {
      return NextResponse.json(
        {
          error:
            "This idempotency key was already used for a different cart payload.",
        },
        { status: 409 }
      );
    }
    if (msg.startsWith("INSUFFICIENT_STOCK:")) {
      return NextResponse.json(
        { error: "Selected cassette is currently reserved or sold out." },
        { status: 409 }
      );
    }
    if (msg === "UNSUPPORTED_SHIPPING_DESTINATION") {
      return NextResponse.json(
        { error: "Shipping to the selected country is not available." },
        { status: 400 }
      );
    }
    if (msg === "PRODUCT_NOT_FOUND") {
      return NextResponse.json(
        { error: "One or more products were not found." },
        { status: 404 }
      );
    }
    return NextResponse.json(
      { error: "Unable to process checkout." },
      { status: 500 }
    );
  }
}
