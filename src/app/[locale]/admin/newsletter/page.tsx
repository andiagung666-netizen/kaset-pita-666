import { setRequestLocale } from "next-intl/server";
import { getAdminPageSession } from "@/lib/auth/guards";

export default async function AdminNewsletterPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);
  const session = await getAdminPageSession();
  if (!session) return null;
  return (
    <div className="border border-secondary bg-surface p-6">
      <h1 className="text-2xl font-black uppercase text-ivory">
        Newsletter Subscribers
      </h1>
      <p className="mt-2 text-xs text-muted">
        Subscriber list and opt-in status backed by newsletter_subscribers.
      </p>
    </div>
  );
}
