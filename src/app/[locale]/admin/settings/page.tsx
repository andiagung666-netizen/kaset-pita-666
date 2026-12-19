import { setRequestLocale } from "next-intl/server";
import { getAdminPageSession, getOwnerPageSession } from "@/lib/auth/guards";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { AdminSettingsForm } from "@/components/admin/AdminSettingsForm";
import { ErrorState } from "@/components/ui/state-feedback";

export default async function AdminSettingsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const adminSession = await getAdminPageSession();
  if (!adminSession) return null;

  const ownerSession = await getOwnerPageSession();
  if (!ownerSession) {
    return (
      <ErrorState
        title="403 — Owner Role Required"
        description="Global store settings may only be modified by the Owner role."
      />
    );
  }

  const supabaseAdmin = createSupabaseAdminClient();
  const { data: settings } = supabaseAdmin
    ? await supabaseAdmin
        .from("store_settings")
        .select(
          "store_name, reservation_timeout_minutes, announcement_id, announcement_en, whatsapp_number"
        )
        .eq("id", 1)
        .maybeSingle()
    : { data: null };

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-black uppercase text-ivory">
        Store Settings (Owner Only)
      </h1>
      <AdminSettingsForm
        initial={{
          storeName: settings?.store_name || "KASET PITA 666",
          reservationTimeoutMinutes:
            Number(settings?.reservation_timeout_minutes) || 15,
          announcementId:
            settings?.announcement_id ||
            "Rilisan kaset pita Indonesia & internasional terbaru hadir setiap minggu",
          announcementEn:
            settings?.announcement_en ||
            "Weekly Indonesian & international cassette drops",
          whatsappNumber: settings?.whatsapp_number || "",
        }}
      />
    </div>
  );
}
