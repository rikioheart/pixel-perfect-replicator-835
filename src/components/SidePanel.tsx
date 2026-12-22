import type { ReactNode } from "react";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";

/**
 * Panneau latéral générique (style Monday / ClickUp) :
 * s'ouvre sur le côté droit, garde la page visible derrière.
 */
export function SidePanel({
  open,
  onOpenChange,
  title,
  description,
  footer,
  children,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  footer?: ReactNode;
  children: ReactNode;
}) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className="flex w-full max-w-full flex-col gap-0 overflow-hidden p-0 sm:max-w-lg"
      >
        <SheetHeader className="min-w-0 border-b border-border bg-card py-4 pl-4 pr-12 text-left sm:pl-6">
          <SheetTitle className="[overflow-wrap:anywhere]">{title}</SheetTitle>
          {description ? <SheetDescription className="[overflow-wrap:anywhere]">{description}</SheetDescription> : null}
        </SheetHeader>
        <div className="min-w-0 flex-1 space-y-4 overflow-y-auto overflow-x-hidden px-4 py-5 [overflow-wrap:anywhere] sm:px-6">{children}</div>
        {footer ? (
          <div className="flex flex-wrap justify-end gap-2 border-t border-border bg-card px-4 py-4 sm:px-6">
            {footer}
          </div>
        ) : null}
      </SheetContent>
    </Sheet>
  );
}
