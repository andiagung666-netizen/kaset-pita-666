import Image from "next/image";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { STORE_BRAND } from "@/config/store";

export async function SiteFooter() {
  const t = await getTranslations("footer");

  return (
    <footer className="border-t border-primary/40 bg-footer text-ivory">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
        <div className="grid grid-cols-2 gap-8 sm:gap-10 lg:grid-cols-4">
          {/* Brand */}
          <div className="col-span-2 space-y-4 lg:col-span-1">
            <div className="flex items-center gap-3">
              <div className="relative h-10 w-10 overflow-hidden border border-primary/60 bg-black">
                <Image
                  src={STORE_BRAND.logoPath}
                  alt={STORE_BRAND.name}
                  fill
                  sizes="40px"
                  className="object-cover"
                />
              </div>
              <div>
                <p className="text-sm font-extrabold tracking-[0.1em]">
                  {STORE_BRAND.name}
                </p>
                <p className="font-mono text-[10px] tracking-[0.16em] text-muted">
                  {STORE_BRAND.subtitle}
                </p>
              </div>
            </div>
            <p className="text-xs leading-relaxed text-muted">
              {STORE_BRAND.taglineEn}
            </p>
          </div>

          {/* Shop */}
          <div>
            <h3 className="font-mono text-xs font-bold uppercase tracking-[0.14em] text-ivory">
              {t("shopHeading")}
            </h3>
            <ul className="mt-4 space-y-2.5 text-xs text-muted">
              <li>
                <Link href="/shop" className="hover:text-neon">
                  {t("links.allCassettes")}
                </Link>
              </li>
              <li>
                <Link href="/new-arrivals" className="hover:text-neon">
                  {t("links.newArrivals")}
                </Link>
              </li>
              <li>
                <Link href="/rare-finds" className="hover:text-neon">
                  {t("links.rareFinds")}
                </Link>
              </li>
              <li>
                <Link href="/genres" className="hover:text-neon">
                  {t("links.genres")}
                </Link>
              </li>
              <li>
                <Link
                  href="/shop?category=indonesian"
                  className="hover:text-neon"
                >
                  {t("links.indonesianPressings")}
                </Link>
              </li>
            </ul>
          </div>

          {/* Help */}
          <div>
            <h3 className="font-mono text-xs font-bold uppercase tracking-[0.14em] text-ivory">
              {t("helpHeading")}
            </h3>
            <ul className="mt-4 space-y-2.5 text-xs text-muted">
              <li>
                <Link href="/policies/shipping" className="hover:text-neon">
                  {t("links.shippingPolicy")}
                </Link>
              </li>
              <li>
                <Link href="/policies/returns" className="hover:text-neon">
                  {t("links.returnPolicy")}
                </Link>
              </li>
              <li>
                <Link href="/checkout" className="hover:text-neon">
                  {t("links.orderTracking")}
                </Link>
              </li>
              <li>
                <Link href="/contact" className="hover:text-neon">
                  {t("links.contact")}
                </Link>
              </li>
            </ul>
          </div>

          {/* About */}
          <div>
            <h3 className="font-mono text-xs font-bold uppercase tracking-[0.14em] text-ivory">
              {t("aboutHeading")}
            </h3>
            <ul className="mt-4 space-y-2.5 text-xs text-muted">
              <li>
                <Link href="/about" className="hover:text-neon">
                  {t("links.ourStory")}
                </Link>
              </li>
              <li>
                <Link href="/editorial" className="hover:text-neon">
                  {t("links.listeningRoom")}
                </Link>
              </li>
              <li>
                <Link href="/policies/grading" className="hover:text-neon">
                  {t("links.gradingGuide")}
                </Link>
              </li>
              <li>
                <Link href="/policies/privacy" className="hover:text-neon">
                  {t("links.privacyPolicy")}
                </Link>
              </li>
              <li>
                <Link href="/policies/terms" className="hover:text-neon">
                  {t("links.terms")}
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-start justify-between gap-3 border-t border-secondary pt-6 text-[11px] text-muted sm:flex-row sm:items-center">
          <p>{t("copyright")}</p>
          <p className="font-mono">{t("currencyNote")}</p>
        </div>
      </div>
    </footer>
  );
}
