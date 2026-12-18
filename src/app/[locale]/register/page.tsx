import { connection } from "next/server";
import { setRequestLocale } from "next-intl/server";
import { redirect } from "@/i18n/navigation";
import { isSupabaseConfigured } from "@/lib/env";
import { getCurrentSessionUser } from "@/lib/auth/guards";
import { RegisterForm } from "@/components/auth/RegisterForm";

export default async function RegisterPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  await connection();
  const { locale } = await params;
  setRequestLocale(locale);

  const session = await getCurrentSessionUser();
  if (session) {
    redirect({ href: "/account", locale });
  }

  return (
    <section className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-14 lg:px-8">
      <RegisterForm supabaseReady={isSupabaseConfigured()} />
    </section>
  );
}
