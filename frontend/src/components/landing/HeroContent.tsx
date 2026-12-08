import { ArrowRightIcon, Button } from "@/components/ui";
import type { HeroContentData } from "@/types/landing";

interface HeroContentProps {
  readonly content: HeroContentData;
}

export function HeroContent({ content }: HeroContentProps) {
  return (
    <div>
      <h1
        id="hero-heading"
        className="text-4xl font-extrabold tracking-[-0.03em] leading-[1.12] text-ink-primary sm:text-5xl xl:text-[54px]"
      >
        <span className="block">{content.headlinePrefix}</span>
        <span className="block">
          {content.headlineLead}{" "}
          <span className="text-brand-primary">{content.headlineAccent}</span>
        </span>
      </h1>

      <p className="mt-5 max-w-lg text-[15px] leading-relaxed text-ink-secondary sm:text-base">
        {content.descriptionLines.map((line) => (
          <span key={line} className="block">
            {line}
          </span>
        ))}
      </p>

      <div className="mt-8 flex flex-wrap items-center gap-3.5">
        <Button
          href={content.primaryCta.href}
          variant="primary"
          size="lg"
          className="min-w-[176px]"
        >
          <span>{content.primaryCta.label}</span>
          <ArrowRightIcon />
        </Button>

        <Button
          href={content.secondaryCta.href}
          variant="dark"
          size="lg"
          className="min-w-[176px]"
        >
          {content.secondaryCta.label}
        </Button>
      </div>
    </div>
  );
}
