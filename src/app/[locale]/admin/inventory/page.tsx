import { setRequestLocale } from "next-intl/server";
import { getAdminPageSession } from "@/lib/auth/guards";
import { getCatalogProducts } from "@/features/catalog/queries";

export default async function AdminInventoryPage({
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
      <h1 className="text-2xl font-black uppercase text-ivory">
        Inventory Units & Movements ({products.length})
      </h1>
      <div className="border border-secondary bg-surface p-5 text-xs">
        <p className="mb-4 text-muted">
          Each unique secondhand cassette is tracked with its own SKU and
          15-minute checkout reservation lock.
        </p>
        <ul className="space-y-2 font-mono">
          {products.map((item) => (
            <li
              key={item.id}
              className="flex flex-wrap items-center justify-between gap-2 border-b border-secondary/60 pb-2"
            >
              <span className="text-ivory">
                {item.sku} — {item.artistName} ({item.albumTitle})
              </span>
              <span className="text-neon">
                {item.stockQuantity > 0
                  ? `AVAILABLE (${item.stockQuantity})`
                  : "SOLD OUT (0)"}
              </span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
