import { setRequestLocale } from "next-intl/server";
import { getAdminPageSession } from "@/lib/auth/guards";

export default async function AdminOrderDetailPage({
  params,
}: {
  params: Promise<{ locale: string; id: string }>;
}) {
  const { locale, id } = await params;
  setRequestLocale(locale);
  const session = await getAdminPageSession();
  if (!session) return null;

  return (
    <div className="border border-secondary bg-surface p-6 text-xs">
      <h1 className="font-mono text-lg font-bold text-ivory">Order: {id}</h1>
      <p className="mt-2 text-muted">
        Order details, payment status, and shipment tracking history load from
        Supabase once connected.
      </p>
    </div>
  );
}
