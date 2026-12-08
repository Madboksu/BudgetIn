import { DailyPricesSection, HeroSection } from "@/components/landing";
import {
  DAILY_PRICES_MOCK,
  HERO_CONTENT,
  HERO_STATS,
} from "@/data/landing.mock";

export default function HomePage() {
  return (
    <main className="flex-1">
      <HeroSection content={HERO_CONTENT} stats={HERO_STATS} />
      <DailyPricesSection snapshot={DAILY_PRICES_MOCK} />
    </main>
  );
}
