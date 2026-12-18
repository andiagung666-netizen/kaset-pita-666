"use client";

import { Button } from "@/components/ui/button";
import { ErrorState } from "@/components/ui/state-feedback";

export default function GlobalLocaleError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <section className="mx-auto max-w-2xl px-4 py-16 sm:px-6">
      <ErrorState
        title="Something went wrong"
        description="An unexpected error occurred while loading this page. Your cart and order safety remain intact."
        action={
          <Button variant="primary" size="sm" onClick={() => reset()}>
            Try Again
          </Button>
        }
      />
    </section>
  );
}
