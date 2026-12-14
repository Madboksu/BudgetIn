import { Container } from "@/components/ui";
import type { FeaturedRecipe, HeroContentData } from "@/types/landing";
import { HeroContent } from "./HeroContent";
import { HeroRecipeCarousel } from "./HeroRecipeCarousel";

interface HeroSectionProps {
  readonly content: HeroContentData;
  readonly featuredRecipes: readonly FeaturedRecipe[];
  readonly isLoading?: boolean;
}

export function HeroSection({
  content,
  featuredRecipes,
  isLoading = false,
}: HeroSectionProps) {
  return (
    <section
      aria-labelledby="hero-heading"
      className="pt-8 pb-10 sm:pt-10 sm:pb-12 lg:pt-12 lg:pb-14"
    >
      <Container>
        <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-5">
            <HeroContent content={content} />
          </div>

          <div className="lg:col-span-7">
            <HeroRecipeCarousel
              recipes={featuredRecipes}
              isLoading={isLoading}
            />
          </div>
        </div>
      </Container>
    </section>
  );
}
