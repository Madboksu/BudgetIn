"use client";

import { cn } from "@/lib/cn";
import type { RecipeFilterId, RecipeFilterTab } from "@/types/landing";

interface RecipeFilterTabsProps {
  readonly tabs: readonly RecipeFilterTab[];
  readonly activeTab: RecipeFilterId;
  readonly onChange: (id: RecipeFilterId) => void;
}

export function RecipeFilterTabs({
  tabs,
  activeTab,
  onChange,
}: RecipeFilterTabsProps) {
  return (
    <div
      role="tablist"
      aria-label="Filter inspirasi menu hemat"
      className="mt-3 flex items-center gap-5 overflow-x-auto border-b border-border-subtle"
    >
      {tabs.map((tab) => {
        const isActive = tab.id === activeTab;
        return (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={isActive}
            onClick={() => onChange(tab.id)}
            className={cn(
              "shrink-0 cursor-pointer border-b-2 pb-2.5 text-xs font-medium whitespace-nowrap transition-colors duration-150 sm:text-sm",
              "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-primary",
              isActive
                ? "border-ink-primary font-bold text-ink-primary"
                : "border-transparent text-ink-muted hover:text-ink-primary",
            )}
          >
            {tab.label}
          </button>
        );
      })}
    </div>
  );
}
