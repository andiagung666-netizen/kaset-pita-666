"use client";

import { useMemo, useState, type FormEvent } from "react";
import { Globe, Lock, ShieldCheck } from "lucide-react";
import { Link, useRouter } from "@/i18n/navigation";
import { useStorefront } from "@/components/providers/storefront-provider";
import {
  getShippingQuotesForCountry,
  SUPPORTED_SHIPPING_COUNTRIES,
} from "@/features/shipping/adapter";
import { formatCurrency } from "@/lib/currency";
import { Button, buttonClasses } from "@/components/ui/button";
import { EmptyState, ErrorState } from "@/components/ui/state-feedback";

export function CheckoutForm() {
  const router = useRouter();
  const { cartItems, subtotalIdr, currency, removeFromCart } = useStorefront();

  const [countryCode, setCountryCode] = useState("ID");
  const quotes = useMemo(
    () => getShippingQuotesForCountry(countryCode),
    [countryCode]
  );
  const selectedQuote = quotes[0] ?? null;

  const [idempotencyKey] = useState(() =>
    typeof crypto !== "undefined" && crypto.randomUUID
      ? crypto.randomUUID()
      : `kp666-${Date.now()}`
  );

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (cartItems.length === 0) {
    return (
      <EmptyState
        title="Your cart is empty"
        description="Add a cassette from the catalog before starting checkout."
        action={
          <Link
            href="/shop"
            className={buttonClasses({ variant: "primary", size: "md" })}
          >
            Browse Cassettes
          </Link>
        }
      />
    );
  }

  const shippingFeeIdr = selectedQuote?.rateIdr ?? 0;
  const totalIdr = subtotalIdr + shippingFeeIdr;

  const handleSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (submitting || !selectedQuote) return;

    setSubmitting(true);
    setError(null);

    const fd = new FormData(e.currentTarget);
    const payload = {
      idempotencyKey,
      customerName: String(fd.get("customerName") ?? ""),
      email: String(fd.get("email") ?? ""),
      phone: String(fd.get("phone") ?? ""),
      addressLine1: String(fd.get("addressLine1") ?? ""),
      city: String(fd.get("city") ?? ""),
      stateProvince: String(fd.get("stateProvince") ?? ""),
      postalCode: String(fd.get("postalCode") ?? ""),
      countryCode,
      shippingMethodCode: selectedQuote.methodCode,
      items: cartItems.map((entry) => ({
        productId: entry.product.id,
        quantity: entry.quantity,
      })),
    };

    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as {
        orderNumber?: string;
        guestToken?: string | null;
        error?: string;
      };

      if (!res.ok || !data.orderNumber) {
        setError(data.error ?? "Unable to process checkout.");
        setSubmitting(false);
        return;
      }

      // Clear local cart items after server reservation succeeds
      for (const item of cartItems) {
        removeFromCart(item.product.id);
      }

      const tokenQuery = data.guestToken
        ? `?token=${encodeURIComponent(data.guestToken)}`
        : "";
      router.push(`/order/${data.orderNumber}${tokenQuery}`);
    } catch {
      setError("Network error while creating order. Please retry safely.");
      setSubmitting(false);
    }
  };

  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
      {/* Left: Customer & Shipping Form */}
      <form
        onSubmit={handleSubmit}
        className="space-y-6 border border-secondary bg-surface p-6 lg:col-span-7"
      >
        <div className="border-b border-secondary pb-3">
          <h2 className="font-mono text-sm font-bold uppercase tracking-[0.12em] text-ivory">
            1. Customer & Shipping Information (Guest or Account)
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div className="sm:col-span-2">
            <label className="block font-mono text-[11px] uppercase text-muted">
              Full Name
            </label>
            <input
              name="customerName"
              required
              minLength={2}
              className="mt-1 w-full border border-secondary bg-background px-3 py-2.5 text-sm text-ivory focus:border-primary focus:outline-none"
            />
          </div>

          <div>
            <label className="block font-mono text-[11px] uppercase text-muted">
              Email (Order Confirmation)
            </label>
            <input
              name="email"
              type="email"
              required
              className="mt-1 w-full border border-secondary bg-background px-3 py-2.5 text-sm text-ivory focus:border-primary focus:outline-none"
            />
          </div>

          <div>
            <label className="block font-mono text-[11px] uppercase text-muted">
              Phone / WhatsApp
            </label>
            <input
              name="phone"
              required
              minLength={6}
              className="mt-1 w-full border border-secondary bg-background px-3 py-2.5 text-sm text-ivory focus:border-primary focus:outline-none"
            />
          </div>

          <div className="sm:col-span-2">
            <label className="block font-mono text-[11px] uppercase text-muted">
              Destination Country
            </label>
            <select
              value={countryCode}
              onChange={(e) => setCountryCode(e.target.value)}
              className="mt-1 w-full border border-secondary bg-background px-3 py-2.5 font-mono text-xs text-ivory focus:border-primary focus:outline-none"
            >
              {SUPPORTED_SHIPPING_COUNTRIES.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.label} ({c.code})
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-2">
            <label className="block font-mono text-[11px] uppercase text-muted">
              Street Address
            </label>
            <input
              name="addressLine1"
              required
              minLength={5}
              className="mt-1 w-full border border-secondary bg-background px-3 py-2.5 text-sm text-ivory focus:border-primary focus:outline-none"
            />
          </div>

          <div>
            <label className="block font-mono text-[11px] uppercase text-muted">
              City
            </label>
            <input
              name="city"
              required
              className="mt-1 w-full border border-secondary bg-background px-3 py-2.5 text-sm text-ivory focus:border-primary focus:outline-none"
            />
          </div>

          <div>
            <label className="block font-mono text-[11px] uppercase text-muted">
              Province / State
            </label>
            <input
              name="stateProvince"
              required
              className="mt-1 w-full border border-secondary bg-background px-3 py-2.5 text-sm text-ivory focus:border-primary focus:outline-none"
            />
          </div>

          <div>
            <label className="block font-mono text-[11px] uppercase text-muted">
              Postal Code
            </label>
            <input
              name="postalCode"
              required
              minLength={3}
              className="mt-1 w-full border border-secondary bg-background px-3 py-2.5 text-sm text-ivory focus:border-primary focus:outline-none"
            />
          </div>
        </div>

        {/* Shipping Method & Customs Notice */}
        {selectedQuote ? (
          <div className="space-y-3 border border-secondary bg-background p-4 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-mono font-bold uppercase text-ivory">
                {selectedQuote.methodNameEn}
              </span>
              <span className="font-mono font-bold text-neon">
                {formatCurrency(selectedQuote.rateIdr, currency)}
              </span>
            </div>
            <p className="text-muted">
              Estimated delivery: {selectedQuote.estimatedDaysMin}–
              {selectedQuote.estimatedDaysMax} business days
            </p>
            {selectedQuote.isInternational ? (
              <div className="flex items-start gap-2 border-t border-secondary pt-2 text-muted">
                <Globe className="mt-0.5 h-4 w-4 shrink-0 text-neon" />
                <p>
                  International orders may be subject to import duties, customs
                  clearance fees, and local taxes in the destination country.
                  These charges are the customer&apos;s responsibility.
                </p>
              </div>
            ) : null}
          </div>
        ) : null}

        {error ? <ErrorState title="Checkout" description={error} /> : null}

        <Button
          type="submit"
          variant="primary"
          size="lg"
          disabled={submitting || !selectedQuote}
          className="w-full"
        >
          <Lock className="h-4 w-4" />
          {submitting
            ? "Reserving Stock & Creating Order..."
            : "Confirm Order & Reserve Stock (15 Min)"}
        </Button>
      </form>

      {/* Right: Order Summary */}
      <aside className="space-y-4 border border-secondary bg-surface p-6 lg:col-span-5">
        <h2 className="border-b border-secondary pb-3 font-mono text-sm font-bold uppercase tracking-[0.12em] text-ivory">
          2. Order Summary
        </h2>

        <ul className="space-y-3">
          {cartItems.map(({ product, quantity }) => (
            <li
              key={product.id}
              className="flex items-center justify-between border-b border-secondary/60 pb-3 text-xs"
            >
              <div>
                <p className="font-bold uppercase text-ivory">
                  {product.artistName} — {product.albumTitle}
                </p>
                <p className="font-mono text-[10px] text-muted">
                  {product.sku} · Qty: {quantity} · Tape:{" "}
                  {product.condition.tapeGrade}
                </p>
              </div>
              <span className="font-mono font-bold text-ivory">
                {formatCurrency(product.sellingPriceIdr * quantity, currency)}
              </span>
            </li>
          ))}
        </ul>

        <div className="space-y-2 pt-2 text-xs">
          <div className="flex justify-between text-muted">
            <span>Subtotal</span>
            <span className="font-mono text-ivory">
              {formatCurrency(subtotalIdr, currency)}
            </span>
          </div>
          <div className="flex justify-between text-muted">
            <span>Shipping</span>
            <span className="font-mono text-ivory">
              {formatCurrency(shippingFeeIdr, currency)}
            </span>
          </div>
          <div className="flex justify-between border-t border-secondary pt-3 text-sm font-bold text-ivory">
            <span>Total</span>
            <div className="text-right font-mono">
              <p>{formatCurrency(totalIdr, currency)}</p>
              {currency !== "IDR" ? (
                <p className="text-[10px] font-normal text-muted">
                  Settlement Base: {formatCurrency(totalIdr, "IDR")}
                </p>
              ) : null}
            </div>
          </div>
        </div>

        <div className="flex items-start gap-2 border border-primary/40 bg-primary/10 p-3 text-[11px] text-ivory/90">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-neon" />
          <p>
            Protected by idempotent order creation and 15-minute atomic stock
            reservation to prevent double transactions and overselling.
          </p>
        </div>
      </aside>
    </div>
  );
}
