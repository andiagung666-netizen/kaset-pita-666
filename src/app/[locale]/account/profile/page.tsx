import { connection } from "next/server";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { getCurrentSessionUser } from "@/lib/auth/guards";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { ProfileForm } from "@/components/account/ProfileForm";
import { buttonClasses } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/state-feedback";

export default async function AccountProfilePage({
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
          title={t("profileTab")}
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
  const { data: profile } = supabase
    ? await supabase
        .from("profiles")
        .select("*")
        .eq("id", session.userId)
        .maybeSingle()
    : { data: null };

  const preferredLocale =
    profile?.preferred_locale === "en" ? "en" : "id";
  const preferredCurrency = (
    ["IDR", "USD", "EUR", "SGD", "JPY"].includes(profile?.preferred_currency)
      ? profile.preferred_currency
      : "IDR"
  ) as "IDR" | "USD" | "EUR" | "SGD" | "JPY";

  return (
    <section className="mx-auto max-w-2xl px-4 py-10 sm:px-6 sm:py-12">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-2xl font-black uppercase text-ivory">
          {t("profileTab")}
        </h1>
        <Link
          href="/account"
          className={buttonClasses({ variant: "outline", size: "sm" })}
        >
          ← {t("title")}
        </Link>
      </div>
      <ProfileForm
        initial={{
          fullName: profile?.full_name ?? "",
          phone: profile?.phone ?? "",
          preferredLocale,
          preferredCurrency,
          newsletterSubscribed: Boolean(profile?.newsletter_subscribed),
        }}
      />
    </section>
  );
}
