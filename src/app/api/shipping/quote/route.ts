import { NextResponse } from "next/server";
import { getShippingQuotesForCountry } from "@/features/shipping/adapter";
import { checkRateLimit, extractClientIp } from "@/lib/security/rate-limit";

export async function GET(request: Request) {
  const ip = extractClientIp(request);
  const rl = checkRateLimit(`shipping:quote:${ip}`, 60, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Too many shipping quote requests." },
      { status: 429, headers: { "Retry-After": String(rl.retryAfterSeconds) } }
    );
  }

  const { searchParams } = new URL(request.url);
  const country = (searchParams.get("country") || "").trim().toUpperCase();

  if (!/^[A-Z]{2}$/.test(country)) {
    return NextResponse.json(
      { error: "Valid 2-letter ISO country code is required." },
      { status: 400 }
    );
  }

  const quotes = getShippingQuotesForCountry(country);
  if (quotes.length === 0) {
    return NextResponse.json(
      {
        supported: false,
        quotes: [],
        error: "Shipping to this destination country is not yet confirmed.",
      },
      { status: 200 }
    );
  }

  return NextResponse.json({ supported: true, quotes }, { status: 200 });
}
