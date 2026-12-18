import { setRequestLocale } from "next-intl/server";
import { getAdminPageSession } from "@/lib/auth/guards";
import { adminUpdateOrderAction } from "@/features/admin/actions";
import { buttonClasses } from "@/components/ui/button";

export default async function AdminOrdersPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const session = await getAdminPageSession();
  if (!session) return null;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-black uppercase text-ivory">
        Order & Fulfillment Management
      </h1>
      <form
        action={async (fd) => {
          "use server";
          await adminUpdateOrderAction(fd);
        }}
        className="grid grid-cols-1 gap-3 border border-secondary bg-surface p-6 sm:grid-cols-2"
      >
        <input
          name="orderNumber"
          placeholder="Order Number (e.g. KP666-2026-123456)"
          required
          className="border border-secondary bg-background px-3 py-2 text-xs text-ivory"
        />
        <select
          name="orderStatus"
          className="border border-secondary bg-background px-3 py-2 font-mono text-xs text-ivory"
        >
          {[
            "pending_payment",
            "paid",
            "processing",
            "shipped",
            "delivered",
            "cancelled",
            "refunded",
          ].map((st) => (
            <option key={st} value={st}>
              {st}
            </option>
          ))}
        </select>
        <input
          name="carrierName"
          placeholder="Carrier (JNE / DHL / Pos Indonesia)"
          className="border border-secondary bg-background px-3 py-2 text-xs text-ivory"
        />
        <input
          name="trackingNumber"
          placeholder="Tracking Number"
          className="border border-secondary bg-background px-3 py-2 text-xs text-ivory"
        />
        <button
          type="submit"
          className={buttonClasses({
            variant: "primary",
            size: "md",
            className: "sm:col-span-2",
          })}
        >
          Update Order & Log Audit
        </button>
      </form>
    </div>
  );
}
