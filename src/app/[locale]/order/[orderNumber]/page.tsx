import { connection } from "next/server";
import { setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { getCurrentSessionUser } from "@/lib/auth/guards";
import { isAdminRole } from "@/lib/auth/roles";
import { getAuthorizedOrder } from "@/features/orders/service";
import { simulateSandboxPaymentAction } from "@/features/orders/sandbox-actions";
import { formatCurrency } from "@/lib/currency";
import { Badge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { ErrorState } from "@/components/ui/state-feedback";

export default async function OrderTrackingPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string; orderNumber: string }>;
  searchParams: Promise<{ token?: string }>;
}) {
  await connection();
  const { locale, orderNumber } = await params;
  const { token } = await searchParams;
  setRequestLocale(locale);

  const sessionUser = await getCurrentSessionUser();
  const order = getAuthorizedOrder({
    orderNumber,
    userId: sessionUser?.userId ?? null,
    guestToken: token ?? null,
  });

  if (!order) {
    return (
      <section className="mx-auto max-w-2xl px-4 py-14 sm:px-6">
        <ErrorState
          title="Access Denied / Order Not Found"
          description="A valid cryptographic guest access token or authenticated order owner session is required to view this order."
          action={
            <Link
              href="/shop"
              className={buttonClasses({ variant: "primary", size: "sm" })}
            >
              Back to Shop
            </Link>
          }
        />
      </section>
    );
  }

  return (
    <section className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-secondary pb-5">
        <div>
          <p className="font-mono text-xs uppercase text-muted">
            Order Confirmation & Tracking
          </p>
          <h1 className="mt-1 font-mono text-2xl font-black text-ivory">
            {order.orderNumber}
          </h1>
        </div>
        <div className="flex gap-2">
          <Badge variant="primary">Order: {order.orderStatus}</Badge>
          <Badge variant="dark">Payment: {order.paymentStatus}</Badge>
        </div>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 md:grid-cols-2">
        <div className="border border-secondary bg-surface p-5 text-xs">
          <h2 className="font-mono font-bold uppercase text-ivory">
            Customer & Shipping Snapshot
          </h2>
          <p className="mt-3 font-bold text-ivory">{order.customerName}</p>
          <p className="text-muted">{order.guestEmail}</p>
          <p className="mt-2 text-muted">{order.shippingAddress.addressLine1}</p>
          <p className="text-muted">
            {order.shippingAddress.city}, {order.shippingAddress.stateProvince}{" "}
            {order.shippingAddress.postalCode} ({order.shippingAddress.countryCode})
          </p>
          <p className="mt-3 font-mono text-[11px] text-muted">
            Reservation expires: {order.reservationExpiresAtIso}
          </p>
        </div>

        <div className="border border-secondary bg-surface p-5 text-xs">
          <h2 className="font-mono font-bold uppercase text-ivory">
            Payment Summary (IDR Authoritative)
          </h2>
          <div className="mt-3 space-y-1.5">
            <div className="flex justify-between text-muted">
              <span>Subtotal</span>
              <span className="font-mono text-ivory">
                {formatCurrency(order.subtotalIdr, "IDR")}
              </span>
            </div>
            <div className="flex justify-between text-muted">
              <span>Shipping ({order.shippingMethodCode})</span>
              <span className="font-mono text-ivory">
                {formatCurrency(order.shippingFeeIdr, "IDR")}
              </span>
            </div>
            <div className="flex justify-between border-t border-secondary pt-2 text-sm font-bold text-ivory">
              <span>Total</span>
              <span className="font-mono">
                {formatCurrency(order.totalIdr, "IDR")}
              </span>
            </div>
          </div>

          {order.paymentStatus === "pending" &&
          order.paymentSession.paymentUrl.startsWith("https://") ? (
            <div className="mt-5 border-t border-secondary pt-4">
              <p className="mb-3 font-mono text-[10px] uppercase text-neon">
                Complete Payment ({order.paymentSession.provider.toUpperCase()})
              </p>
              <a
                href={order.paymentSession.paymentUrl}
                rel="noopener noreferrer"
                className={buttonClasses({ variant: "primary", size: "md" })}
              >
                Pay Now via Midtrans →
              </a>
            </div>
          ) : null}

          {order.paymentStatus === "pending" &&
          (process.env.NODE_ENV !== "production" ||
            (sessionUser && isAdminRole(sessionUser.role))) ? (
            <div className="mt-5 border-t border-secondary pt-4">
              <p className="mb-2 font-mono text-[10px] uppercase text-neon">
                Sandbox Payment Gateway Simulator (Dev / Admin Only)
              </p>
              <div className="flex flex-wrap gap-2">
                {(["paid", "failed", "expired"] as const).map((outcome) => (
                  <form key={outcome} action={simulateSandboxPaymentAction}>
                    <input
                      type="hidden"
                      name="orderNumber"
                      value={order.orderNumber}
                    />
                    <input
                      type="hidden"
                      name="guestToken"
                      value={token ?? ""}
                    />
                    <input type="hidden" name="outcome" value={outcome} />
                    <button
                      type="submit"
                      className={buttonClasses({
                        variant: outcome === "paid" ? "primary" : "outline",
                        size: "sm",
                      })}
                    >
                      Simulate {outcome}
                    </button>
                  </form>
                ))}
              </div>
            </div>
          ) : order.paymentStatus === "pending" ? (
            <div className="mt-5 border-t border-secondary pt-4">
              <p className="font-mono text-[10px] uppercase text-muted">
                Awaiting verified payment gateway confirmation. Payment status
                updates automatically via signed webhook.
              </p>
            </div>
          ) : null}
        </div>
      </div>

      <div className="mt-6 border border-secondary bg-surface p-5">
        <h2 className="font-mono text-xs font-bold uppercase text-ivory">
          Immutable Order Item Snapshots
        </h2>
        <ul className="mt-4 space-y-3">
          {order.items.map((item) => (
            <li
              key={item.productId}
              className="flex items-center justify-between border-b border-secondary/60 pb-3 text-xs"
            >
              <div>
                <p className="font-bold uppercase text-ivory">
                  {item.artistName} — {item.albumTitle}
                </p>
                <p className="font-mono text-[10px] text-muted">
                  {item.sku} · Qty: {item.quantity}
                </p>
              </div>
              <span className="font-mono font-bold text-ivory">
                {formatCurrency(item.unitPriceIdr, "IDR")}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
