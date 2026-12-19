import { Link } from "@/i18n/navigation";
import { getAdminPageSession, getCurrentSessionUser } from "@/lib/auth/guards";
import { buttonClasses } from "@/components/ui/button";
import { ErrorState } from "@/components/ui/state-feedback";

const ADMIN_NAV = [
  { href: "/admin", label: "Overview" },
  { href: "/admin/products", label: "Products" },
  { href: "/admin/inventory", label: "Inventory" },
  { href: "/admin/categories", label: "Categories" },
  { href: "/admin/genres", label: "Genres" },
  { href: "/admin/orders", label: "Orders" },
  { href: "/admin/customers", label: "Customers" },
  { href: "/admin/editorial", label: "Editorial" },
  { href: "/admin/newsletter", label: "Newsletter" },
  { href: "/admin/settings", label: "Settings" },
] as const;

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getAdminPageSession();

  if (!session) {
    const currentUser = await getCurrentSessionUser();
    const description = currentUser
      ? `Anda login sebagai ${currentUser.email} dengan role "${currentUser.role.toUpperCase()}". Akses /admin membutuhkan role OWNER atau ADMIN di tabel public.user_roles.`
      : "Access to /admin requires an authenticated Owner or Admin account verified via server-side RBAC (user_roles). Silakan login terlebih dahulu.";

    return (
      <section className="mx-auto max-w-2xl px-4 py-16 sm:px-6">
        <ErrorState
          title="403 — Admin Authorization Required"
          description={description}
          action={
            <Link
              href={currentUser ? "/account" : "/login"}
              className={buttonClasses({ variant: "primary", size: "sm" })}
            >
              {currentUser ? "Ke Halaman Akun" : "Sign In"}
            </Link>
          }
        />
      </section>
    );
  }

  return (
    <div className="mx-auto grid max-w-7xl grid-cols-1 gap-8 px-4 py-10 sm:px-6 lg:grid-cols-12 lg:px-8">
      <aside className="border border-secondary bg-surface p-4 lg:col-span-3">
        <div className="border-b border-secondary pb-3">
          <p className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-neon">
            KASET PITA 666 ADMIN
          </p>
          <p className="mt-1 font-mono text-xs text-muted">
            {session.email} ({session.role.toUpperCase()})
          </p>
        </div>
        <nav className="mt-4 flex flex-wrap gap-1.5 lg:flex-col">
          {ADMIN_NAV.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="px-3 py-2 font-mono text-xs uppercase tracking-[0.08em] text-ivory/90 hover:bg-primary/20 hover:text-neon"
            >
              {item.label}
            </Link>
          ))}
        </nav>
      </aside>
      <main className="lg:col-span-9">{children}</main>
    </div>
  );
}
