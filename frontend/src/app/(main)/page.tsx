import {
  HeroSection,
  IngredientPricesSection,
  RecipeInspirationSection,
} from "@/components/landing";
import {
  FEATURED_RECIPES,
  HERO_CONTENT,
  INGREDIENT_PRICES_DATA,
  RECIPE_FILTER_TABS,
  RECIPE_INSPIRATION_HEADING,
  RECIPE_INSPIRATIONS,
} from "@/data/landing.mock";

export default function HomePage() {
  return (
    <main className="flex-1">
      <HeroSection
        content={HERO_CONTENT}
        featuredRecipes={FEATURED_RECIPES}
      />
      <IngredientPricesSection data={INGREDIENT_PRICES_DATA} />
      <RecipeInspirationSection
        heading={RECIPE_INSPIRATION_HEADING}
        tabs={RECIPE_FILTER_TABS}
        recipes={RECIPE_INSPIRATIONS}
      />
    </main>
  );
}
