import { setRequestLocale } from "next-intl/server";
import { getAdminPageSession } from "@/lib/auth/guards";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { Badge } from "@/components/ui/badge";

interface CustomerProfileRow {
  id: string;
  email: string;
  full_name: string | null;
  phone: string | null;
  preferred_locale: string;
  preferred_currency: string;
  newsletter_subscribed: boolean;
  created_at: string;
}

export default async function AdminCustomersPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const session = await getAdminPageSession();
  if (!session) return null;

  const supabaseAdmin = createSupabaseAdminClient();
  let profiles: CustomerProfileRow[] = [];
  const roleByUserId = new Map<string, string>();

  if (supabaseAdmin) {
    const [{ data: profileRows }, { data: roleRows }] = await Promise.all([
      supabaseAdmin
        .from("profiles")
        .select(
          "id, email, full_name, phone, preferred_locale, preferred_currency, newsletter_subscribed, created_at"
        )
        .order("created_at", { ascending: false })
        .limit(100),
      supabaseAdmin.from("user_roles").select("user_id, role"),
    ]);

    profiles = (profileRows ?? []) as CustomerProfileRow[];
    for (const r of roleRows ?? []) {
      roleByUserId.set(String(r.user_id), String(r.role));
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black uppercase text-ivory">
          Customers & Roles ({profiles.length})
        </h1>
        <p className="mt-1 text-xs text-muted">
          Daftar akun terdaftar beserta role otoritatif dari tabel profiles &
          user_roles.
        </p>
      </div>

      {profiles.length === 0 ? (
        <div className="border border-secondary bg-surface p-6 text-xs text-muted">
          Belum ada akun terdaftar atau Supabase service-role belum aktif.
        </div>
      ) : (
        <div className="overflow-x-auto border border-secondary bg-surface">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-secondary bg-surface-elevated font-mono text-[10px] uppercase text-muted">
              <tr>
                <th className="px-4 py-3">Name / Email</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3">Phone</th>
                <th className="px-4 py-3">Preferences</th>
                <th className="px-4 py-3">Joined</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-secondary/60">
              {profiles.map((p) => {
                const role = (roleByUserId.get(p.id) ?? "customer").toUpperCase();
                return (
                  <tr key={p.id}>
                    <td className="px-4 py-3">
                      <p className="font-bold text-ivory">
                        {p.full_name || "—"}
                      </p>
                      <p className="font-mono text-[11px] text-muted">
                        {p.email}
                      </p>
                    </td>
                    <td className="px-4 py-3">
                      <Badge
                        variant={
                          role === "OWNER" || role === "ADMIN"
                            ? "primary"
                            : "dark"
                        }
                      >
                        {role}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 font-mono text-muted">
                      {p.phone || "—"}
                    </td>
                    <td className="px-4 py-3 font-mono text-[11px] text-muted">
                      {p.preferred_locale.toUpperCase()} · {p.preferred_currency}
                      {p.newsletter_subscribed ? " · Newsletter" : ""}
                    </td>
                    <td className="px-4 py-3 font-mono text-[11px] text-muted">
                      {new Date(p.created_at).toLocaleDateString("id-ID")}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
