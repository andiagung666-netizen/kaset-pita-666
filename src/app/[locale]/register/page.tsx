import { setRequestLocale } from "next-intl/server";
import { isSupabaseConfigured } from "@/lib/env";
import { RegisterForm } from "@/components/auth/RegisterForm";

export default async function RegisterPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  return (
    <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
      <RegisterForm supabaseReady={isSupabaseConfigured()} />
    </section>
  );
}
