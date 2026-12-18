import { connection } from "next/server";
import { getTranslations, setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { getCurrentSessionUser } from "@/lib/auth/guards";
import { isAdminRole } from "@/lib/auth/roles";
import { logoutAction } from "@/features/customers/actions";
import { buttonClasses } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/state-feedback";

export default async function AccountPage({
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
          title={t("title")}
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

  return (
    <section className="mx-auto max-w-5xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-secondary pb-6">
        <div>
          <h1 className="text-2xl font-black uppercase tracking-[0.02em] text-ivory sm:text-3xl">
            {t("title")}
          </h1>
          <p className="mt-1 font-mono text-xs text-muted">
            {session.email} · {session.role.toUpperCase()}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {isAdminRole(session.role) ? (
            <Link
              href="/admin"
              className={buttonClasses({ variant: "primary", size: "sm" })}
            >
              Admin Dashboard →
            </Link>
          ) : null}

          <form
            action={async () => {
              "use server";
              await logoutAction();
            }}
          >
            <button
              type="submit"
              className={buttonClasses({ variant: "outline", size: "sm" })}
            >
              {t("logout")}
            </button>
          </form>
        </div>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <Link
          href="/account/profile"
          className="border border-secondary bg-surface p-6 transition-colors hover:border-primary"
        >
          <h2 className="font-mono text-sm font-bold uppercase tracking-[0.1em] text-ivory">
            {t("profileTab")}
          </h2>
          <p className="mt-2 text-xs text-muted">{t("subtitle")}</p>
        </Link>

        <Link
          href="/account/addresses"
          className="border border-secondary bg-surface p-6 transition-colors hover:border-primary"
        >
          <h2 className="font-mono text-sm font-bold uppercase tracking-[0.1em] text-ivory">
            {t("addressesTab")}
          </h2>
          <p className="mt-2 text-xs text-muted">
            Indonesia & international delivery addresses
          </p>
        </Link>

        <Link
          href="/account/orders"
          className="border border-secondary bg-surface p-6 transition-colors hover:border-primary"
        >
          <h2 className="font-mono text-sm font-bold uppercase tracking-[0.1em] text-ivory">
            {t("ordersTab")}
          </h2>
          <p className="mt-2 text-xs text-muted">{t("ordersEmptyDesc")}</p>
        </Link>
      </div>
    </section>
  );
}
