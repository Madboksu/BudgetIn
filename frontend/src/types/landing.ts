export interface NavLinkItem {
  readonly label: string;
  readonly href: string;
}

export interface ActionLink {
  readonly label: string;
  readonly href: string;
}

export interface HeroContentData {
  readonly headlinePrefix: string;
  readonly headlineLead: string;
  readonly headlineAccent: string;
  readonly descriptionLines: readonly string[];
  readonly primaryCta: ActionLink;
  readonly secondaryCta: ActionLink;
  readonly visual: {
    readonly src: string;
    readonly alt: string;
    readonly width: number;
    readonly height: number;
  };
}

export type StatAccent = "brand" | "neutral";

export interface HeroStatItem {
  readonly id: string;
  readonly value: string;
  readonly label: string;
  readonly accent: StatAccent;
}

export type PriceSourceType = "official" | "community";

export type PriceTrendDirection = "stable" | "up" | "down";

export interface IngredientPriceItem {
  readonly id: string;
  readonly ingredientName: string;
  readonly price: number;
  readonly unit: string;
  readonly sourceType: PriceSourceType;
  readonly sourceLabel: string;
  readonly trendDirection?: PriceTrendDirection;
  readonly trendPercent?: number;
  readonly marketName?: string;
  readonly isVerified?: boolean;
  readonly isHighlighted?: boolean;
}

export interface DailyPricesSnapshot {
  readonly titlePrefix: string;
  readonly regionName: string;
  readonly observedDateLabel: string;
  readonly viewAllAction: ActionLink;
  readonly items: readonly IngredientPriceItem[];
}
