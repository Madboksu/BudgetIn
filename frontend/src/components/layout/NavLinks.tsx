"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAuth } from "@/components/auth";
import { cn } from "@/lib/cn";
import { ROUTES } from "@/lib/routes";
import type { NavLinkItem } from "@/types/landing";

interface NavLinksProps {
  readonly items: readonly NavLinkItem[];
  readonly orientation?: "horizontal" | "vertical";
  readonly onNavigate?: () => void;
  readonly className?: string;
}

export function NavLinks({
  items,
  orientation = "horizontal",
  onNavigate,
  className,
}: NavLinksProps) {
  const pathname = usePathname();
  const { user } = useAuth();

  const visibleItems: readonly NavLinkItem[] = user
    ? [...items, { label: "Saved Recipes", href: ROUTES.savedRecipes }]
    : items;

  return (
    <ul
      className={cn(
        orientation === "horizontal"
          ? "flex h-full items-center justify-center gap-7 lg:gap-9"
          : "flex flex-col gap-1",
        className,
      )}
    >
      {visibleItems.map((item) => {
        const isActive =
          item.href === "/"
            ? pathname === "/"
            : pathname === item.href || pathname.startsWith(`${item.href}/`);

        return (
          <li
            key={item.href}
            className={orientation === "horizontal" ? "h-full" : undefined}
          >
            <Link
              href={item.href}
              onClick={onNavigate}
              aria-current={isActive ? "page" : undefined}
              className={cn(
                "text-sm font-medium transition-colors duration-150",
                "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand-primary",
                orientation === "horizontal"
                  ? cn(
                      "inline-flex h-full items-center border-b-2 px-1",
                      isActive
                        ? "border-brand-primary font-semibold text-brand-primary"
                        : "border-transparent text-ink-secondary hover:text-ink-primary",
                    )
                  : cn(
                      "block rounded-lg px-3 py-2",
                      isActive
                        ? "bg-brand-soft font-semibold text-brand-primary"
                        : "text-ink-secondary hover:bg-surface-muted hover:text-ink-primary",
                    ),
              )}
            >
              {item.label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
