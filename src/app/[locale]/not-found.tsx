import { Link } from "@/i18n/navigation";
import { buttonClasses } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/state-feedback";

export default function LocaleNotFound() {
  return (
    <section className="mx-auto max-w-2xl px-4 py-16 sm:px-6">
      <EmptyState
        title="404 — Page Not Found"
        description="The cassette or page you are looking for could not be found."
        action={
          <Link
            href="/shop"
            className={buttonClasses({ variant: "primary", size: "sm" })}
          >
            Browse Cassettes
          </Link>
        }
      />
    </section>
  );
}
