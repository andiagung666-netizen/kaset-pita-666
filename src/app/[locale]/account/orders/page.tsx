import { connection } from "next/server";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { getCurrentSessionUser } from "@/lib/auth/guards";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { formatCurrency } from "@/lib/currency";
import { Badge } from "@/components/ui/badge";
import { buttonClasses } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/state-feedback";

interface CustomerOrderRow {
  id: string;
  order_number: string;
  total_idr: number;
  order_status: string;
  payment_status: string;
  created_at: string;
}

export default async function AccountOrdersPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  await connection();
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("account");
  const tAuth = await getTranslations("auth");
  const session = await getCurrentSessionUser();

  if (!session) {
    return (
      <section className="mx-auto max-w-3xl px-4 py-14 sm:px-6">
        <EmptyState
          title={t("ordersTab")}
          description={t("signInRequired")}
          action={
            <Link
              href="/login"
              className={buttonClasses({ variant: "primary", size: "md" })}
            >
              {tAuth("loginCta")}
            </Link>
          }
        />
      </section>
    );
  }

  const supabase = await createSupabaseServerClient();
  const { data: orders } = supabase
    ? await supabase
        .from("orders")
        .select(
          "id, order_number, total_idr, order_status, payment_status, created_at"
        )
        .eq("user_id", session.userId)
        .order("created_at", { ascending: false })
        .limit(50)
    : { data: [] };

  const orderList = (orders ?? []) as CustomerOrderRow[];

  return (
    <section className="mx-auto max-w-4xl px-4 py-10 sm:px-6 sm:py-12">
      <div className="mb-6 flex items-center justify-between gap-3">
        <h1 className="text-2xl font-black uppercase text-ivory">
          {t("ordersTab")} ({orderList.length})
        </h1>
        <Link
          href="/account"
          className={buttonClasses({ variant: "outline", size: "sm" })}
        >
          ← {t("title")}
        </Link>
      </div>

      {orderList.length === 0 ? (
        <EmptyState
          title={t("ordersEmptyTitle")}
          description={t("ordersEmptyDesc")}
          action={
            <Link
              href="/shop"
              className={buttonClasses({ variant: "primary", size: "md" })}
            >
              Browse Cassettes
            </Link>
          }
        />
      ) : (
        <div className="space-y-4">
          {orderList.map((order) => (
            <div
              key={order.id}
              className="flex flex-wrap items-center justify-between gap-4 border border-secondary bg-surface p-5 text-xs"
            >
              <div>
                <p className="font-mono text-sm font-bold text-ivory">
                  {order.order_number}
                </p>
                <p className="mt-1 font-mono text-[11px] text-muted">
                  {new Date(order.created_at).toLocaleString("id-ID")} ·{" "}
                  {formatCurrency(Number(order.total_idr), "IDR")}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant="primary">Order: {order.order_status}</Badge>
                <Badge variant="dark">Payment: {order.payment_status}</Badge>
                <Link
                  href={`/order/${order.order_number}`}
                  className={buttonClasses({ variant: "outline", size: "sm" })}
                >
                  Track →
                </Link>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
