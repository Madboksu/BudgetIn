export interface NavLinkItem {
  readonly label: string;
  readonly href: string;
}

export interface ActionLink {
  readonly label: string;
  readonly href: string;
}

export interface HeroContentData {
  readonly headlineStart: string;
  readonly headlineHighlight: string;
  readonly headlineEnd: string;
  readonly descriptionLines: readonly string[];
  readonly primaryCta: ActionLink;
}

export interface FeaturedRecipe {
  readonly id: string;
  readonly badge: string;
  readonly title: string;
  readonly estimatedCost: number;
  readonly durationMinutes: number;
  readonly servings: number;
  readonly imageSrc: string;
  readonly imageAlt: string;
  readonly href: string;
}

export type PriceDeltaStatus = "down" | "up" | "stable";

export interface IngredientMarketItem {
  readonly id: string;
  readonly name: string;
  readonly unitLabel: string;
  readonly price: number;
  readonly deltaStatus: PriceDeltaStatus;
  readonly deltaAmount: number;
  readonly imageSrc: string;
  readonly imageAlt: string;
  readonly href?: string;
}

export interface IngredientPricesSectionData {
  readonly title: string;
  readonly regionName: string;
  readonly subtitle: string;
  readonly viewAllAction: ActionLink;
  readonly items: readonly IngredientMarketItem[];
}

export type RecipeFilterId = "all" | "under-25k" | "25k-50k" | "quick";

export interface RecipeFilterTab {
  readonly id: RecipeFilterId;
  readonly label: string;
}

export interface RecipeInspirationItem {
  readonly id: string;
  readonly title: string;
  readonly durationMinutes: number;
  readonly servings: number;
  readonly estimatedCost: number;
  readonly imageSrc: string;
  readonly imageAlt: string;
  readonly href: string;
}

export interface FooterColumn {
  readonly heading: string;
  readonly links: readonly NavLinkItem[];
}
