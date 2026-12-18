import { setRequestLocale } from "next-intl/server";
import { getAdminPageSession } from "@/lib/auth/guards";

export default async function AdminCustomersPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const session = await getAdminPageSession();
  if (!session) return null;
  return (
    <div className="border border-secondary bg-surface p-6">
      <h1 className="text-2xl font-black uppercase text-ivory">Customers</h1>
      <p className="mt-2 text-xs text-muted">
        Registered customer directory and order history appear here once
        Supabase Auth & Profiles are connected.
      </p>
    </div>
  );
}
