"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import {
  ChevronDown,
  Menu,
  Search,
  ShoppingBag,
  User,
  X,
} from "lucide-react";
import { Link, usePathname, useRouter } from "@/i18n/navigation";
import { INITIAL_GENRES, STORE_BRAND } from "@/config/store";
import { SUPPORTED_CURRENCIES, type DisplayCurrency } from "@/lib/currency";
import { useStorefront } from "@/components/providers/storefront-provider";
import { cn } from "@/lib/utils";

export function SiteHeader() {
  const t = useTranslations("nav");
  const locale = useLocale();
  const pathname = usePathname();
  const router = useRouter();
  const { currency, setCurrency, cartCount, setIsCartOpen, setIsSearchOpen } =
    useStorefront();

  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  const switchLocale = (nextLocale: "id" | "en") => {
    router.replace(pathname, { locale: nextLocale });
  };

  return (
    <header className="sticky top-0 z-40 w-full border-b border-secondary bg-background/95 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-2 px-3 sm:h-16 sm:gap-4 sm:px-6 lg:px-8">
        {/* Left: Brand Logo & Wordmark */}
        <div className="flex min-w-0 items-center gap-2 sm:gap-3">
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            aria-label={t("menu")}
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center border border-secondary text-ivory hover:border-primary lg:hidden"
          >
            <Menu className="h-5 w-5" />
          </button>

          <Link href="/" className="group flex min-w-0 items-center gap-2 sm:gap-3">
            <div className="relative h-8 w-8 shrink-0 overflow-hidden border border-primary/60 bg-black sm:h-9 sm:w-9">
              <Image
                src={STORE_BRAND.logoPath}
                alt={STORE_BRAND.name}
                fill
                sizes="36px"
                className="object-cover"
                priority
              />
            </div>
            <div className="flex min-w-0 items-baseline gap-2.5">
              <span className="whitespace-nowrap text-xs font-extrabold tracking-[0.06em] text-ivory sm:text-base sm:tracking-[0.08em]">
                {STORE_BRAND.name}
              </span>
              <span className="hidden border-l border-secondary pl-2.5 font-mono text-[10px] tracking-[0.16em] text-muted xl:inline-block">
                {STORE_BRAND.subtitle}
              </span>
            </div>
          </Link>
        </div>

        {/* Center: Desktop Navigation */}
        <nav
          aria-label="Main navigation"
          className="hidden items-center gap-6 lg:flex"
        >
          <div className="group relative">
            <Link
              href="/shop"
              className="inline-flex items-center gap-1 py-2 text-xs font-semibold uppercase tracking-[0.08em] text-ivory/90 transition-colors hover:text-neon"
            >
              {t("shop")}
              <ChevronDown className="h-3.5 w-3.5" />
            </Link>
            <div className="invisible absolute left-0 top-full w-56 border border-secondary bg-surface-elevated p-2 opacity-0 shadow-xl transition-all group-hover:visible group-hover:opacity-100">
              <Link
                href="/shop"
                className="block px-3 py-2 text-xs font-medium text-ivory hover:bg-primary/20 hover:text-neon"
              >
                {t("allCassettes")}
              </Link>
              <Link
                href="/shop?category=indonesian"
                className="block px-3 py-2 text-xs font-medium text-ivory hover:bg-primary/20 hover:text-neon"
              >
                {t("indonesianPressings")}
              </Link>
              <Link
                href="/shop?category=international"
                className="block px-3 py-2 text-xs font-medium text-ivory hover:bg-primary/20 hover:text-neon"
              >
                {t("internationalCollection")}
              </Link>
            </div>
          </div>

          <div className="group relative">
            <Link
              href="/genres"
              className="inline-flex items-center gap-1 py-2 text-xs font-semibold uppercase tracking-[0.08em] text-ivory/90 transition-colors hover:text-neon"
            >
              {t("genres")}
              <ChevronDown className="h-3.5 w-3.5" />
            </Link>
            <div className="invisible absolute left-0 top-full grid w-64 grid-cols-2 gap-1 border border-secondary bg-surface-elevated p-2 opacity-0 shadow-xl transition-all group-hover:visible group-hover:opacity-100">
              {INITIAL_GENRES.map((genre) => (
                <Link
                  key={genre.slug}
                  href={`/genres?genre=${genre.slug}`}
                  className="px-2.5 py-1.5 text-xs text-ivory hover:bg-primary/20 hover:text-neon"
                >
                  {genre.label}
                </Link>
              ))}
            </div>
          </div>

          <Link
            href="/new-arrivals"
            className="whitespace-nowrap text-xs font-semibold uppercase tracking-[0.08em] text-ivory/90 transition-colors hover:text-neon"
          >
            {t("newArrivals")}
          </Link>
          <Link
            href="/rare-finds"
            className="whitespace-nowrap text-xs font-semibold uppercase tracking-[0.08em] text-ivory/90 transition-colors hover:text-neon"
          >
            {t("rareFinds")}
          </Link>
          <Link
            href="/editorial"
            className="whitespace-nowrap text-xs font-semibold uppercase tracking-[0.08em] text-ivory/90 transition-colors hover:text-neon"
          >
            {t("editorial")}
          </Link>
          <Link
            href="/about"
            className="whitespace-nowrap text-xs font-semibold uppercase tracking-[0.08em] text-ivory/90 transition-colors hover:text-neon"
          >
            {t("about")}
          </Link>
        </nav>

        {/* Right: Locale, Currency, Search, Account, Cart */}
        <div className="flex shrink-0 items-center gap-0.5 sm:gap-2.5">
          {/* Locale Switcher */}
          <div
            className="hidden items-center border border-secondary bg-surface sm:flex"
            role="group"
            aria-label={t("language")}
          >
            {(["id", "en"] as const).map((loc) => (
              <button
                key={loc}
                type="button"
                onClick={() => switchLocale(loc)}
                className={cn(
                  "px-2 py-1 font-mono text-[10px] font-bold uppercase transition-colors cursor-pointer",
                  locale === loc
                    ? "bg-primary text-white"
                    : "text-muted hover:text-ivory"
                )}
              >
                {loc}
              </button>
            ))}
          </div>

          {/* Currency Selector */}
          <label className="hidden items-center sm:flex">
            <span className="sr-only">{t("currency")}</span>
            <select
              value={currency}
              onChange={(e) => setCurrency(e.target.value as DisplayCurrency)}
              aria-label={t("currency")}
              className="border border-secondary bg-surface px-2 py-1 font-mono text-[11px] font-semibold text-ivory focus:border-primary focus:outline-none cursor-pointer"
            >
              {SUPPORTED_CURRENCIES.map((c) => (
                <option key={c} value={c} className="bg-surface text-ivory">
                  {c}
                </option>
              ))}
            </select>
          </label>

          {/* Search */}
          <button
            type="button"
            onClick={() => setIsSearchOpen(true)}
            aria-label={t("search")}
            className="inline-flex h-10 w-10 items-center justify-center text-ivory/90 transition-colors hover:text-neon cursor-pointer"
          >
            <Search className="h-[18px] w-[18px]" />
          </button>

          {/* Account */}
          <Link
            href="/account"
            aria-label={t("account")}
            className="inline-flex h-10 w-10 items-center justify-center text-ivory/90 transition-colors hover:text-neon"
          >
            <User className="h-[18px] w-[18px]" />
          </Link>

          {/* Cart */}
          <button
            type="button"
            onClick={() => setIsCartOpen(true)}
            aria-label={t("cart")}
            className="relative inline-flex h-10 w-10 items-center justify-center text-ivory/90 transition-colors hover:text-neon cursor-pointer"
          >
            <ShoppingBag className="h-[18px] w-[18px]" />
            <span className="absolute right-0.5 top-1 flex h-4 min-w-4 items-center justify-center bg-primary px-1 font-mono text-[10px] font-bold leading-none text-white">
              {cartCount}
            </span>
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen ? (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/75 backdrop-blur-xs"
            onClick={() => setMobileOpen(false)}
          />
          <div className="relative z-10 flex h-dvh w-80 max-w-[85vw] flex-col overflow-y-auto border-r border-secondary bg-surface p-5">
            <div className="flex items-center justify-between border-b border-secondary pb-4">
              <span className="font-mono text-xs font-bold tracking-[0.14em] text-ivory">
                {STORE_BRAND.name}
              </span>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                aria-label={t("close")}
                className="inline-flex h-9 w-9 items-center justify-center text-muted hover:text-ivory"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <nav className="mt-4 flex flex-col gap-1">
              {[
                { href: "/", label: t("home") },
                { href: "/shop", label: t("shop") },
                { href: "/genres", label: t("genres") },
                { href: "/new-arrivals", label: t("newArrivals") },
                { href: "/rare-finds", label: t("rareFinds") },
                { href: "/editorial", label: t("editorial") },
                { href: "/about", label: t("about") },
                { href: "/account", label: t("account") },
                { href: "/login", label: "Login / Register" },
              ].map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className="border-b border-secondary/60 py-3 text-sm font-semibold uppercase tracking-[0.08em] text-ivory hover:text-neon"
                >
                  {item.label}
                </Link>
              ))}
            </nav>

            <div className="mt-auto space-y-4 border-t border-secondary pt-4">
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs uppercase text-muted">
                  {t("language")}
                </span>
                <div className="flex border border-secondary">
                  {(["id", "en"] as const).map((loc) => (
                    <button
                      key={loc}
                      type="button"
                      onClick={() => {
                        switchLocale(loc);
                        setMobileOpen(false);
                      }}
                      className={cn(
                        "px-2.5 py-1 font-mono text-xs font-bold uppercase",
                        locale === loc
                          ? "bg-primary text-white"
                          : "text-muted"
                      )}
                    >
                      {loc}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between">
                <span className="font-mono text-xs uppercase text-muted">
                  {t("currency")}
                </span>
                <select
                  value={currency}
                  onChange={(e) => setCurrency(e.target.value as DisplayCurrency)}
                  className="border border-secondary bg-background px-2.5 py-1 font-mono text-xs text-ivory"
                >
                  {SUPPORTED_CURRENCIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>
        </div>
      ) : null}
    </header>
  );
}
