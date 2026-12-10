"use client";

import { useLocale } from "@/components/preferences";
import { ArrowRightIcon, Button } from "@/components/ui";
import type { HeroContentData } from "@/types/landing";

interface HeroContentProps {
  readonly content: HeroContentData;
}

export function HeroContent({ content }: HeroContentProps) {
  const { t } = useLocale();
  const descriptionLines = [
    t("landing.heroDescLine1"),
    t("landing.heroDescLine2"),
  ];

  return (
    <div>
      <h1
        id="hero-heading"
        className="text-4xl font-extrabold leading-[1.1] tracking-[-0.03em] text-ink-primary sm:text-5xl xl:text-[54px]"
      >
        <span>{t("landing.heroHeadlineStart")} </span>
        <span className="relative inline-block text-brand-primary">
          {t("landing.heroHeadlineHighlight")}
          <svg
            viewBox="0 0 140 12"
            fill="none"
            aria-hidden="true"
            className="absolute -bottom-1 left-0 h-2.5 w-full text-brand-primary/80"
            preserveAspectRatio="none"
          >
            <path
              d="M2 8.5C38 2.5 102 2 138 7.5"
              stroke="currentColor"
              strokeWidth="4"
              strokeLinecap="round"
            />
          </svg>
        </span>
        <span className="block">{t("landing.heroHeadlineEnd")}</span>
      </h1>

      <p className="mt-5 max-w-md text-sm leading-relaxed text-ink-secondary sm:text-[15px]">
        {descriptionLines.map((line) => (
          <span key={line} className="block">
            {line}
          </span>
        ))}
      </p>

      <div className="mt-7">
        <Button
          href={content.primaryCta.href}
          variant="primary"
          size="lg"
          className="min-w-[164px] rounded-xl"
        >
          <span>{t("landing.heroCta")}</span>
          <ArrowRightIcon />
        </Button>
      </div>
    </div>
  );
}
