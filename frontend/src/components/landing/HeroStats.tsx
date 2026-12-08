import type { HeroStatItem } from "@/types/landing";
import { StatCard } from "./StatCard";

interface HeroStatsProps {
  readonly items: readonly HeroStatItem[];
}

export function HeroStats({ items }: HeroStatsProps) {
  return (
    <div
      aria-label="Ringkasan keunggulan BudgetIn"
      className="mt-10 grid grid-cols-1 gap-3.5 sm:grid-cols-3"
    >
      {items.map((stat) => (
        <StatCard key={stat.id} stat={stat} />
      ))}
    </div>
  );
}
