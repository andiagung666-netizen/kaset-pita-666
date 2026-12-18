import { setRequestLocale } from "next-intl/server";
import { getAdminPageSession } from "@/lib/auth/guards";
import { SAMPLE_CASSETTES } from "@/features/catalog/sample-catalog";
import { listRecentAuditLogs } from "@/lib/security/audit";
import { formatCurrency } from "@/lib/currency";

export default async function AdminDashboardPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const session = await getAdminPageSession();
  if (!session) return null;

  const totalCatalogValue = SAMPLE_CASSETTES.reduce(
    (sum, item) => sum + item.sellingPriceIdr,
    0
  );
  const lowStockCount = SAMPLE_CASSETTES.filter(
    (item) => item.stockQuantity <= 1
  ).length;
  const recentAuditLogs = listRecentAuditLogs(5);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-black uppercase text-ivory">
          Admin Dashboard Overview
        </h1>
        <p className="mt-1 text-xs text-muted">
          Single-vendor operations summary, inventory status, and audit trail.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
        {[
          { label: "Products", value: String(SAMPLE_CASSETTES.length) },
          { label: "1-of-1 Low Stock", value: String(lowStockCount) },
          {
            label: "Catalog Value",
            value: formatCurrency(totalCatalogValue, "IDR"),
          },
          { label: "Pending Payments", value: "0" },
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
        {recentAuditLogs.length === 0 ? (
          <p className="mt-3 text-xs text-muted">
            No administrative mutations recorded in this session yet.
          </p>
        ) : (
          <ul className="mt-3 space-y-2 font-mono text-xs">
            {recentAuditLogs.map((log) => (
              <li
                key={log.id}
                className="flex justify-between border-b border-secondary/50 pb-2 text-muted"
              >
                <span>
                  {log.action} ({log.entityType})
                </span>
                <span>{log.createdAtIso}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
