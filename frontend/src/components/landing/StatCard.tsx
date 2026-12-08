import { cn } from "@/lib/cn";
import type { HeroStatItem } from "@/types/landing";

interface StatCardProps {
  readonly stat: HeroStatItem;
}

export function StatCard({ stat }: StatCardProps) {
  return (
    <div className="flex flex-col justify-center rounded-xl border border-border-subtle bg-surface px-4 py-4 shadow-[0_1px_2px_rgba(16,24,40,0.03)] sm:px-5">
      <p
        className={cn(
          "text-lg font-extrabold tracking-tight sm:text-[19px]",
          stat.accent === "brand" ? "text-brand-primary" : "text-ink-primary",
        )}
      >
        {stat.value}
      </p>
      <p className="mt-1 text-xs leading-snug text-ink-muted">{stat.label}</p>
    </div>
  );
}
