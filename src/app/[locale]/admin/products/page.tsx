import { setRequestLocale } from "next-intl/server";
import { Link } from "@/i18n/navigation";
import { getAdminPageSession } from "@/lib/auth/guards";
import { getCatalogProducts } from "@/features/catalog/queries";
import { formatCurrency } from "@/lib/currency";
import { buttonClasses } from "@/components/ui/button";

export default async function AdminProductsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const session = await getAdminPageSession();
  if (!session) return null;

  const products = await getCatalogProducts();

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-black uppercase text-ivory">
          Products ({products.length})
        </h1>
        <Link
          href="/admin/products/new"
          className={buttonClasses({ variant: "primary", size: "sm" })}
        >
          + Upload Kaset Baru
        </Link>
      </div>

      <div className="overflow-x-auto border border-secondary bg-surface">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-secondary bg-surface-elevated font-mono text-[10px] uppercase text-muted">
            <tr>
              <th className="px-4 py-3">SKU</th>
              <th className="px-4 py-3">Artist / Album</th>
              <th className="px-4 py-3">Grades (S/T/J/C)</th>
              <th className="px-4 py-3">Price (IDR)</th>
              <th className="px-4 py-3">Stock</th>
              <th className="px-4 py-3">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-secondary/60">
            {products.map((item) => (
              <tr key={item.id}>
                <td className="px-4 py-3 font-mono text-ivory">{item.sku}</td>
                <td className="px-4 py-3">
                  <strong className="text-ivory">{item.artistName}</strong> —{" "}
                  <span className="text-muted">{item.albumTitle}</span>
                </td>
                <td className="px-4 py-3 font-mono text-muted">
                  {item.condition.cassetteGrade}/{item.condition.tapeGrade}/
                  {item.condition.jcardGrade}/{item.condition.caseGrade}
                </td>
                <td className="px-4 py-3 font-mono text-ivory">
                  {formatCurrency(item.sellingPriceIdr, "IDR")}
                </td>
                <td className="px-4 py-3 font-mono text-neon">
                  {item.stockQuantity}
                </td>
                <td className="px-4 py-3">
                  <div className="flex items-center gap-3">
                    <Link
                      href={`/product/${item.slug}`}
                      className="font-mono text-[11px] text-ivory/80 hover:text-neon hover:underline"
                    >
                      View
                    </Link>
                    <Link
                      href={`/admin/products/${item.id}`}
                      className="font-mono text-[11px] text-neon hover:underline"
                    >
                      Edit
                    </Link>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
