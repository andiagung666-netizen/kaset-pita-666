import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { hasLocale, NextIntlClientProvider } from "next-intl";
import {
  getMessages,
  getTranslations,
  setRequestLocale,
} from "next-intl/server";
import { routing } from "@/i18n/routing";
import { StorefrontProvider } from "@/components/providers/storefront-provider";
import { AnnouncementBar } from "@/components/layout/AnnouncementBar";
import { SiteHeader } from "@/components/layout/SiteHeader";
import { SiteFooter } from "@/components/layout/SiteFooter";
import { CartDrawer } from "@/components/layout/CartDrawer";
import { SearchDrawer } from "@/components/layout/SearchDrawer";
import { ConditionModal } from "@/components/layout/ConditionModal";
import "../globals.css";

export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const resolvedLocale = hasLocale(routing.locales, locale)
    ? locale
    : routing.defaultLocale;
  const t = await getTranslations({
    locale: resolvedLocale,
    namespace: "metadata",
  });

  return {
    title: t("title"),
    description: t("description"),
  };
}

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;

  if (!hasLocale(routing.locales, locale)) {
    notFound();
  }

  setRequestLocale(locale);
  const messages = await getMessages();

  return (
    <html lang={locale} className="h-full">
      <body className="flex min-h-full flex-col bg-background text-ivory antialiased">
        <NextIntlClientProvider messages={messages}>
          <StorefrontProvider>
            <AnnouncementBar />
            <Suspense
              fallback={
                <div className="h-16 w-full border-b border-secondary bg-background" />
              }
            >
              <SiteHeader />
            </Suspense>
            <main className="flex-1">
              <Suspense fallback={null}>{children}</Suspense>
            </main>
            <SiteFooter />
            <CartDrawer />
            <SearchDrawer />
            <ConditionModal />
          </StorefrontProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
