import { setRequestLocale } from "next-intl/server";
import { getAdminPageSession, getOwnerPageSession } from "@/lib/auth/guards";
import { adminUpdateSettingsAction } from "@/features/admin/actions";
import { buttonClasses } from "@/components/ui/button";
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

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-black uppercase text-ivory">
        Store Settings (Owner Only)
      </h1>
      <form
        action={async (fd) => {
          "use server";
          await adminUpdateSettingsAction(fd);
        }}
        className="space-y-4 border border-secondary bg-surface p-6"
      >
        <div>
          <label className="block font-mono text-xs uppercase text-muted">
            Store Name
          </label>
          <input
            name="storeName"
            defaultValue="KASET PITA 666"
            required
            className="mt-1 w-full border border-secondary bg-background px-3 py-2 text-xs text-ivory"
          />
        </div>
        <div>
          <label className="block font-mono text-xs uppercase text-muted">
            Reservation Timeout (Minutes)
          </label>
          <input
            name="reservationTimeoutMinutes"
            type="number"
            min={5}
            max={60}
            defaultValue={15}
            required
            className="mt-1 w-full border border-secondary bg-background px-3 py-2 text-xs text-ivory"
          />
        </div>
        <div>
          <label className="block font-mono text-xs uppercase text-muted">
            Announcement Bar (ID)
          </label>
          <input
            name="announcementId"
            defaultValue="Rilisan kaset pita Indonesia & internasional terbaru hadir setiap minggu"
            className="mt-1 w-full border border-secondary bg-background px-3 py-2 text-xs text-ivory"
          />
        </div>
        <div>
          <label className="block font-mono text-xs uppercase text-muted">
            Announcement Bar (EN)
          </label>
          <input
            name="announcementEn"
            defaultValue="Weekly Indonesian & international cassette drops"
            className="mt-1 w-full border border-secondary bg-background px-3 py-2 text-xs text-ivory"
          />
        </div>
        <button
          type="submit"
          className={buttonClasses({ variant: "primary", size: "md" })}
        >
          Save Settings
        </button>
      </form>
    </div>
  );
}
