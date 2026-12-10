"use client";

import Image from "next/image";
import Link from "next/link";
import { useLocale } from "@/components/preferences";
import { ArrowLeftIcon } from "@/components/ui";
import { cn } from "@/lib/cn";
import { ROUTES } from "@/lib/routes";
import type { AuthPanelContent } from "@/types/auth";

interface AuthBrandPanelProps {
  readonly content: AuthPanelContent;
}

export function AuthBrandPanel({ content }: AuthBrandPanelProps) {
  const { t } = useLocale();
  const isDark = content.tone === "dark";

  const eyebrow = isDark
    ? t("auth.loginPanelEyebrow")
    : t("auth.registerPanelEyebrow");
  const headlineLines = isDark
    ? [
        t("auth.loginPanelLine1"),
        t("auth.loginPanelLine2"),
        t("auth.loginPanelLine3"),
      ]
    : [
        t("auth.registerPanelLine1"),
        t("auth.registerPanelLine2"),
        t("auth.registerPanelLine3"),
      ];

  return (
    <aside
      className={cn(
        "relative flex flex-col justify-between overflow-hidden px-6 py-7 sm:px-10 sm:py-9 lg:min-h-dvh lg:px-12 lg:py-12 xl:px-14",
        isDark ? "bg-[#1c1917] text-white" : "bg-brand-primary text-white",
      )}
    >
      <div>
        <div className="flex items-center justify-between gap-4">
          <Link
            href={ROUTES.home}
            className={cn(
              "inline-flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.12em] transition-opacity hover:opacity-85",
              "focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white",
              isDark ? "text-brand-primary" : "text-white/95",
            )}
          >
            <span
              aria-hidden="true"
              className={cn(
                "h-2 w-2 rounded-full",
                isDark ? "bg-brand-primary" : "bg-white",
              )}
            />
            <span>{eyebrow}</span>
          </Link>

          <Link
            href={ROUTES.home}
            className={cn(
              "inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-colors lg:hidden",
              isDark
                ? "bg-white/10 text-white hover:bg-white/15"
                : "bg-black/15 text-white hover:bg-black/25",
            )}
          >
            <ArrowLeftIcon className="h-3.5 w-3.5" />
            <span>{t("auth.homeShort")}</span>
          </Link>
        </div>

        <p className="mt-5 text-2xl font-extrabold leading-[1.18] tracking-[-0.025em] text-white sm:text-3xl lg:mt-8 lg:text-4xl xl:text-[42px]">
          {headlineLines.map((line) => (
            <span key={line} className="block">
              {line}
            </span>
          ))}
        </p>
      </div>

      {/* Dummy visual ditampilkan mulai layar desktop agar tampilan mobile tetap ringkas */}
      <div className="mt-8 hidden lg:block">
        <div
          className={cn(
            "overflow-hidden rounded-2xl",
            isDark
              ? "border border-brand-primary/30 bg-[#1a1a1d]"
              : "bg-[#1c1917] shadow-[0_12px_32px_rgba(0,0,0,0.2)]",
          )}
        >
          <Image
            src={content.visual.src}
            alt={content.visual.alt}
            width={content.visual.width}
            height={content.visual.height}
            className="h-auto w-full object-cover"
            preload
          />
        </div>
      </div>
    </aside>
  );
}
