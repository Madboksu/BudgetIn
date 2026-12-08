import type { ReactNode } from "react";
import { Navbar } from "@/components/layout";

interface MainLayoutProps {
  readonly children: ReactNode;
}

export default function MainLayout({ children }: MainLayoutProps) {
  return (
    <>
      <Navbar />
      <div className="flex flex-1 flex-col">{children}</div>
    </>
  );
}
