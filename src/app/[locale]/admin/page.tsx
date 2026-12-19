import { setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { getAdminPageSession } from "@/lib/auth/guards";
import { getCatalogProducts } from "@/features/catalog/queries";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { listRecentAuditLogs } from "@/lib/security/audit";
import { formatCurrency } from "@/lib/currency";
import { buttonClasses } from "@/components/ui/button";

export default async function AdminDashboardPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const session = await getAdminPageSession();
  if (!session) return null;

  const products = await getCatalogProducts();
  const totalCatalogValue = products.reduce(
    (sum, item) => sum + item.sellingPriceIdr,
    0
  );
  const lowStockCount = products.filter(
    (item) => item.stockQuantity <= 1
  ).length;

  let pendingPaymentsCount = 0;
  let auditEntries: Array<{
    id: string;
    action: string;
    entityType: string;
    createdAtIso: string;
  }> = listRecentAuditLogs(10);

  const supabaseAdmin = createSupabaseAdminClient();
  if (supabaseAdmin) {
    const [{ count }, { data: dbLogs }] = await Promise.all([
      supabaseAdmin
        .from("orders")
        .select("id", { count: "exact", head: true })
        .eq("payment_status", "pending"),
      supabaseAdmin
        .from("audit_logs")
        .select("id, action, entity_type, created_at")
        .order("created_at", { ascending: false })
        .limit(10),
    ]);

    pendingPaymentsCount = count ?? 0;
    if (dbLogs && dbLogs.length > 0) {
      auditEntries = dbLogs.map((l) => ({
        id: String(l.id),
        action: String(l.action),
        entityType: String(l.entity_type),
        createdAtIso: String(l.created_at),
      }));
    }
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-black uppercase text-ivory">
            Admin Dashboard Overview
          </h1>
          <p className="mt-1 text-xs text-muted">
            Single-vendor operations summary, inventory status, and audit trail.
          </p>
        </div>
        <Link
          href="/admin/products/new"
          className={buttonClasses({ variant: "primary", size: "sm" })}
        >
          + Upload Kaset Baru
        </Link>
      </div>

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        {[
          { label: "Products", value: String(products.length) },
          { label: "1-of-1 Low Stock", value: String(lowStockCount) },
          {
            label: "Catalog Value",
            value: formatCurrency(totalCatalogValue, "IDR"),
          },
          { label: "Pending Payments", value: String(pendingPaymentsCount) },
        ].map((kpi) => (
          <div
            key={kpi.label}
            className="border border-secondary bg-surface p-4"
          >
            <p className="font-mono text-[10px] uppercase tracking-[0.1em] text-muted">
              {kpi.label}
            </p>
            <p className="mt-2 font-mono text-lg font-bold text-ivory">
              {kpi.value}
            </p>
          </div>
        ))}
      </div>

      <div className="border border-secondary bg-surface p-5">
        <h2 className="font-mono text-xs font-bold uppercase tracking-[0.12em] text-ivory">
          Recent Security Audit Logs
        </h2>
        {auditEntries.length === 0 ? (
          <p className="mt-3 text-xs text-muted">
            No administrative mutations recorded yet.
          </p>
        ) : (
          <ul className="mt-3 space-y-2 font-mono text-xs">
            {auditEntries.map((log) => (
              <li
                key={log.id}
                className="flex flex-wrap justify-between gap-2 border-b border-secondary/50 pb-2 text-muted"
              >
                <span>
                  {log.action} ({log.entityType})
                </span>
                <span>{new Date(log.createdAtIso).toLocaleString("id-ID")}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
