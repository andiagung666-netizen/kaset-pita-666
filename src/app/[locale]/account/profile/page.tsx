import { connection } from "next/server";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { getCurrentSessionUser } from "@/lib/auth/guards";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { updateProfileAction } from "@/features/customers/actions";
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

  return (
    <section className="mx-auto max-w-2xl px-4 py-12 sm:px-6">
      <h1 className="text-2xl font-black uppercase text-ivory">
        {t("profileTab")}
      </h1>
      <form
        action={async (fd) => {
          "use server";
          await updateProfileAction(fd);
        }}
        className="mt-6 space-y-4 border border-secondary bg-surface p-6"
      >
        <div>
          <label className="block font-mono text-xs uppercase text-muted">
            Full Name
          </label>
          <input
            name="fullName"
            defaultValue={profile?.full_name ?? ""}
            required
            className="mt-1 w-full border border-secondary bg-background px-3 py-2 text-sm text-ivory"
          />
        </div>
        <div>
          <label className="block font-mono text-xs uppercase text-muted">
            Phone / WhatsApp
          </label>
          <input
            name="phone"
            defaultValue={profile?.phone ?? ""}
            className="mt-1 w-full border border-secondary bg-background px-3 py-2 text-sm text-ivory"
          />
        </div>
        <button
          type="submit"
          className={buttonClasses({ variant: "primary", size: "md" })}
        >
          Save Profile
        </button>
      </form>
    </section>
  );
}
