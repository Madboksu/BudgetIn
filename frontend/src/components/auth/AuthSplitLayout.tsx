import type { ReactNode } from "react";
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

      <main className="flex flex-1 items-center justify-center px-4 py-8 sm:px-8 sm:py-12 lg:col-span-7 lg:px-12">
        {children}
      </main>
    </div>
  );
}
