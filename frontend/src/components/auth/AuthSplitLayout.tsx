import type { ReactNode } from "react";
import { LocaleToggle, ThemeToggle } from "@/components/preferences";
import type { AuthPanelContent } from "@/types/auth";
import { AuthBrandPanel } from "./AuthBrandPanel";

interface AuthSplitLayoutProps {
  readonly panel: AuthPanelContent;
  readonly children: ReactNode;
}

export function AuthSplitLayout({ panel, children }: AuthSplitLayoutProps) {
  return (
    <div className="grid min-h-dvh grid-cols-1 bg-canvas lg:grid-cols-12">
      <div className="lg:col-span-5">
        <AuthBrandPanel content={panel} />
      </div>

      <main className="relative flex flex-1 flex-col items-center justify-center px-4 py-8 sm:px-8 sm:py-12 lg:col-span-7 lg:px-12">
        <div className="mb-6 flex w-full max-w-[420px] items-center justify-end gap-2 lg:absolute lg:right-8 lg:top-6 lg:mb-0 lg:w-auto">
          <LocaleToggle />
          <ThemeToggle />
        </div>
        {children}
      </main>
    </div>
  );
}
