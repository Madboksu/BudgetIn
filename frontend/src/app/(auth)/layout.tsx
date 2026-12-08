import type { ReactNode } from "react";

interface AuthLayoutProps {
  readonly children: ReactNode;
}

export default function AuthLayout({ children }: AuthLayoutProps) {
  return <div className="flex min-h-dvh flex-1 flex-col">{children}</div>;
}
