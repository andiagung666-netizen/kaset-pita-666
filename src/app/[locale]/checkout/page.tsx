import { getTranslations, setRequestLocale } from "next-intl/server";
import { CheckoutForm } from "@/components/checkout/CheckoutForm";

export default async function CheckoutPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const t = await getTranslations("pages");

  return (
    <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="mb-8 border-b border-secondary pb-5">
        <h1 className="text-3xl font-black uppercase tracking-[-0.01em] text-ivory">
          {t("checkoutTitle")}
        </h1>
        <p className="mt-2 text-sm text-muted">
          Guest checkout & registered checkout with 15-minute atomic inventory
          reservation.
        </p>
      </div>
      <CheckoutForm />
    </section>
  );
}
