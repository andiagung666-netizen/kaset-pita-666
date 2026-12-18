import { setRequestLocale } from "next-intl/server";
import { isSupabaseConfigured } from "@/lib/env";
import { LoginForm } from "@/components/auth/LoginForm";

export default async function LoginPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  return (
    <section className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
      <LoginForm supabaseReady={isSupabaseConfigured()} />
    </section>
  );
}
