import { getMessages } from "next-intl/server";
import {
  Camera,
  Globe,
  Headphones,
  PackageCheck,
  ShieldCheck,
} from "lucide-react";

interface BenefitItem {
  key: string;
  title: string;
  description: string;
}

const ICON_MAP = {
  packed: PackageCheck,
  authentic: Camera,
  shipping: Globe,
  payment: ShieldCheck,
  musicFirst: Headphones,
} as const;

export async function StoreBenefitsSection() {
  const messages = (await getMessages()) as {
    benefits?: { items?: BenefitItem[] };
  };
  const items = messages.benefits?.items ?? [];

  return (
    <section className="border-b border-secondary bg-surface py-10">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 divide-y divide-secondary sm:grid-cols-2 sm:divide-y-0 sm:divide-x lg:grid-cols-5">
          {items.map((item) => {
            const Icon =
              ICON_MAP[item.key as keyof typeof ICON_MAP] ?? PackageCheck;
            return (
              <div
                key={item.key}
                className="flex items-start gap-3.5 px-4 py-4 first:pl-0 last:pr-0"
              >
                <Icon
                  className="mt-0.5 h-5 w-5 shrink-0 text-neon"
                  aria-hidden="true"
                />
                <div>
                  <h3 className="font-mono text-xs font-bold uppercase tracking-[0.08em] text-ivory">
                    {item.title}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-muted">
                    {item.description}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
