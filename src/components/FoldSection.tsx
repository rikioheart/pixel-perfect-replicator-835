import type { ComponentType, ReactNode } from "react";
import { ChevronDown, CircleHelp } from "lucide-react";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";

/** Encadré dépliant : un titre toujours visible, le détail à la demande. */
export function FoldSection({
  title,
  icon: Icon,
  hint,
  defaultOpen = false,
  contentClassName = "space-y-3 text-sm",
  children,
}: {
  title: string;
  icon?: ComponentType<{ className?: string }>;
  hint?: string;
  defaultOpen?: boolean;
  contentClassName?: string;
  children: ReactNode;
}) {
  return (
    <Collapsible className="panel" defaultOpen={defaultOpen}>
      <CollapsibleTrigger className="group flex w-full items-center justify-between gap-2 p-4 text-left text-sm font-medium">
        <span className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
          {Icon ? <Icon className="size-4 shrink-0 text-primary" aria-hidden /> : null}
          <span>{title}</span>
          {hint ? <span className="text-xs font-normal text-muted-foreground">{hint}</span> : null}
        </span>
        <ChevronDown className="size-4 shrink-0 transition-transform group-data-[state=open]:rotate-180" aria-hidden />
      </CollapsibleTrigger>
      <CollapsibleContent className={`border-t border-border px-4 pb-4 pt-3 ${contentClassName}`}>
        {children}
      </CollapsibleContent>
    </Collapsible>
  );
}

/** « Comment ça marche ? » : la même aide dépliante sur toutes les pages de Paramètres. */
export function HowItWorks({ children }: { children: ReactNode }) {
  return (
    <FoldSection title="Comment ça marche ?" icon={CircleHelp} contentClassName="space-y-3 text-sm text-muted-foreground">
      {children}
    </FoldSection>
  );
}

/** Un paragraphe titré de l'aide. */
export function HowItWorksPoint({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div>
      <p className="font-medium text-foreground">{title}</p>
      <div>{children}</div>
    </div>
  );
}
