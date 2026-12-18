import { connection } from "next/server";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { getCurrentSessionUser } from "@/lib/auth/guards";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  deleteAddressAction,
  upsertAddressAction,
} from "@/features/customers/actions";
import { buttonClasses } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/state-feedback";

export default async function AccountAddressesPage({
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
          title={t("addressesTab")}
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
  const { data: addresses } = supabase
    ? await supabase
        .from("addresses")
        .select("*")
        .eq("user_id", session.userId)
        .order("is_default", { ascending: false })
    : { data: [] };

  return (
    <section className="mx-auto max-w-4xl px-4 py-12 sm:px-6">
      <h1 className="text-2xl font-black uppercase text-ivory">
        {t("addressesTab")}
      </h1>

      <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-2">
        {(addresses ?? []).map((addr) => (
          <div
            key={addr.id}
            className="border border-secondary bg-surface p-4 text-xs"
          >
            <p className="font-mono font-bold uppercase text-neon">
              {addr.label} {addr.is_default ? "· DEFAULT" : ""}
            </p>
            <p className="mt-1 font-bold text-ivory">{addr.recipient_name}</p>
            <p className="text-muted">{addr.address_line1}</p>
            <p className="text-muted">
              {addr.city}, {addr.state_province} {addr.postal_code} (
              {addr.country_code})
            </p>
            <form
              action={async () => {
                "use server";
                await deleteAddressAction(addr.id);
              }}
              className="mt-3"
            >
              <button
                type="submit"
                className="font-mono text-[10px] uppercase text-muted hover:text-neon cursor-pointer"
              >
                Delete
              </button>
            </form>
          </div>
        ))}
      </div>

      <form
        action={async (fd) => {
          "use server";
          await upsertAddressAction(fd);
        }}
        className="mt-8 grid grid-cols-1 gap-3 border border-secondary bg-surface p-6 sm:grid-cols-2"
      >
        <input
          name="label"
          placeholder="Label (Home / Studio)"
          defaultValue="Home"
          className="border border-secondary bg-background px-3 py-2 text-xs text-ivory"
        />
        <input
          name="recipientName"
          placeholder="Recipient Name"
          required
          className="border border-secondary bg-background px-3 py-2 text-xs text-ivory"
        />
        <input
          name="phone"
          placeholder="Phone"
          required
          className="border border-secondary bg-background px-3 py-2 text-xs text-ivory"
        />
        <input
          name="countryCode"
          placeholder="Country ISO (ID, US, JP)"
          defaultValue="ID"
          maxLength={2}
          required
          className="border border-secondary bg-background px-3 py-2 text-xs text-ivory"
        />
        <input
          name="addressLine1"
          placeholder="Street Address"
          required
          className="border border-secondary bg-background px-3 py-2 text-xs text-ivory sm:col-span-2"
        />
        <input
          name="city"
          placeholder="City"
          required
          className="border border-secondary bg-background px-3 py-2 text-xs text-ivory"
        />
        <input
          name="stateProvince"
          placeholder="Province / State"
          required
          className="border border-secondary bg-background px-3 py-2 text-xs text-ivory"
        />
        <input
          name="postalCode"
          placeholder="Postal Code"
          required
          className="border border-secondary bg-background px-3 py-2 text-xs text-ivory"
        />
        <button
          type="submit"
          className={buttonClasses({ variant: "primary", size: "md" })}
        >
          Save Address
        </button>
      </form>
    </section>
  );
}
