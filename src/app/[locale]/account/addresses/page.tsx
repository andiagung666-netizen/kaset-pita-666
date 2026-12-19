import { connection } from "next/server";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { getCurrentSessionUser } from "@/lib/auth/guards";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import {
  AddressesManager,
  type SavedAddressItem,
} from "@/components/account/AddressesManager";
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
    <section className="mx-auto max-w-4xl px-4 py-10 sm:px-6 sm:py-12">
      <div className="mb-6 flex items-center justify-between gap-3">
        <h1 className="text-2xl font-black uppercase text-ivory">
          {t("addressesTab")}
        </h1>
        <Link
          href="/account"
          className={buttonClasses({ variant: "outline", size: "sm" })}
        >
          ← {t("title")}
        </Link>
      </div>

      <AddressesManager addresses={(addresses ?? []) as SavedAddressItem[]} />
    </section>
  );
}
