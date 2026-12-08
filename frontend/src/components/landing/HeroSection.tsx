import { Container } from "@/components/ui";
import type { HeroContentData, HeroStatItem } from "@/types/landing";
import { HeroContent } from "./HeroContent";
import { HeroStats } from "./HeroStats";
import { HeroVisual } from "./HeroVisual";

interface HeroSectionProps {
  readonly content: HeroContentData;
  readonly stats: readonly HeroStatItem[];
}

export function HeroSection({ content, stats }: HeroSectionProps) {
  return (
    <section
      aria-labelledby="hero-heading"
      className="pt-10 pb-10 lg:pt-14 lg:pb-12"
    >
      <Container>
        <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12 lg:gap-12">
          <div className="lg:col-span-6">
            <HeroContent content={content} />
            <HeroStats items={stats} />
          </div>

          <div className="lg:col-span-6">
            <HeroVisual visual={content.visual} />
          </div>
        </div>
      </Container>
    </section>
  );
}
