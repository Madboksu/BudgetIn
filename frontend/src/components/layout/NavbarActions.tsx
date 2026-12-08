import { Button } from "@/components/ui";
import { cn } from "@/lib/cn";
import type { ActionLink } from "@/types/landing";

interface NavbarActionsProps {
  readonly loginAction: ActionLink;
  readonly createMenuAction: ActionLink;
  readonly fullWidth?: boolean;
  readonly onActionClick?: () => void;
  readonly className?: string;
}

export function NavbarActions({
  loginAction,
  createMenuAction,
  fullWidth = false,
  onActionClick,
  className,
}: NavbarActionsProps) {
  return (
    <div
      className={cn(
        "flex items-center gap-2.5",
        fullWidth && "w-full flex-col sm:flex-row",
        className,
      )}
    >
      <Button
        href={loginAction.href}
        variant="outline"
        size="md"
        onClick={onActionClick}
        className={cn(fullWidth ? "w-full" : "min-w-[88px]")}
      >
        {loginAction.label}
      </Button>
      <Button
        href={createMenuAction.href}
        variant="primary"
        size="md"
        onClick={onActionClick}
        className={cn(fullWidth ? "w-full" : "min-w-[116px]")}
      >
        {createMenuAction.label}
      </Button>
    </div>
  );
}
