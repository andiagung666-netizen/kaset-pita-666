import { setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { getAdminPageSession } from "@/lib/auth/guards";
import { NewProductForm } from "@/components/admin/NewProductForm";
import { buttonClasses } from "@/components/ui/button";

export default async function AdminNewProductPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const session = await getAdminPageSession();
  if (!session) return null;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-black uppercase text-ivory sm:text-2xl">
            Upload Kaset Baru
          </h1>
          <p className="mt-1 text-xs text-muted">
            Unggah foto barang asli, audio preview 20 detik, grading 4 bagian, dan
            tracklist langsung ke katalog Kaset Pita 666.
          </p>
        </div>
        <Link
          href="/admin/products"
          className={buttonClasses({ variant: "outline", size: "sm" })}
        >
          ← Daftar Produk
        </Link>
      </div>

      <NewProductForm />
    </div>
  );
}
