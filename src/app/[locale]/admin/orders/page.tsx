import { setRequestLocale } from "next-intl/server";
import { getAdminPageSession } from "@/lib/auth/guards";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { formatCurrency } from "@/lib/currency";
import { AdminOrderUpdateForm } from "@/components/admin/AdminOrderUpdateForm";
import { Badge } from "@/components/ui/badge";

interface AdminOrderRow {
  id: string;
  order_number: string;
  customer_name: string;
  guest_email: string | null;
  total_idr: number;
  order_status: string;
  payment_status: string;
  created_at: string;
}

export default async function AdminOrdersPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const session = await getAdminPageSession();
  if (!session) return null;

  const supabaseAdmin = createSupabaseAdminClient();
  let orders: AdminOrderRow[] = [];

  if (supabaseAdmin) {
    const { data } = await supabaseAdmin
      .from("orders")
      .select(
        "id, order_number, customer_name, guest_email, total_idr, order_status, payment_status, created_at"
      )
      .order("created_at", { ascending: false })
      .limit(50);
    orders = (data ?? []) as AdminOrderRow[];
  }

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-black uppercase text-ivory">
        Order & Fulfillment Management ({orders.length})
      </h1>

      <AdminOrderUpdateForm />

      <div className="overflow-x-auto border border-secondary bg-surface">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-secondary bg-surface-elevated font-mono text-[10px] uppercase text-muted">
            <tr>
              <th className="px-4 py-3">Order #</th>
              <th className="px-4 py-3">Customer</th>
              <th className="px-4 py-3">Total</th>
              <th className="px-4 py-3">Order Status</th>
              <th className="px-4 py-3">Payment</th>
              <th className="px-4 py-3">Date</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-secondary/60">
            {orders.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-6 text-center text-muted">
                  Belum ada pesanan tercatat di database.
                </td>
              </tr>
            ) : (
              orders.map((order) => (
                <tr key={order.id}>
                  <td className="px-4 py-3 font-mono font-bold text-ivory">
                    {order.order_number}
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-semibold text-ivory">
                      {order.customer_name}
                    </p>
                    <p className="font-mono text-[11px] text-muted">
                      {order.guest_email || "—"}
                    </p>
                  </td>
                  <td className="px-4 py-3 font-mono text-ivory">
                    {formatCurrency(Number(order.total_idr), "IDR")}
                  </td>
                  <td className="px-4 py-3">
                    <Badge variant="primary">{order.order_status}</Badge>
                  </td>
                  <td className="px-4 py-3">
                    <Badge variant="dark">{order.payment_status}</Badge>
                  </td>
                  <td className="px-4 py-3 font-mono text-[11px] text-muted">
                    {new Date(order.created_at).toLocaleDateString("id-ID")}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
