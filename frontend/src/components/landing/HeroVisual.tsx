import Image from "next/image";
import type { HeroContentData } from "@/types/landing";

interface HeroVisualProps {
  readonly visual: HeroContentData["visual"];
}

export function HeroVisual({ visual }: HeroVisualProps) {
  return (
    <div className="relative flex w-full items-center justify-center lg:justify-end">
      <div className="relative w-full max-w-[580px] overflow-hidden rounded-3xl">
        <Image
          src={visual.src}
          alt={visual.alt}
          width={visual.width}
          height={visual.height}
          className="h-auto w-full object-contain"
          preload
        />
      </div>
    </div>
  );
}
