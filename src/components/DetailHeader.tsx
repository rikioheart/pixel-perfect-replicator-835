import type { ReactNode } from "react";
import { ENTITY_ICON, type EntityKind } from "@/lib/entity-icons";

/**
 * Haut de fiche commun (projet, événement, activité) : pictogramme, nature, statuts, repères clés,
 * puis l'action principale unique à droite. Le titre reste dans AppShell.
 */
export function DetailHeader({ kind, label, badges, meta, primary, children }: {
  kind: EntityKind;
  label: string;
  badges?: ReactNode;
  meta?: ReactNode;
  primary?: ReactNode;
  children?: ReactNode;
}) {
  const Icon = ENTITY_ICON[kind];
  return (
    <section aria-label="En bref" className="panel mb-4 space-y-3 p-4">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
        <div className="flex min-w-0 items-start gap-3">
          <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-secondary text-secondary-foreground" aria-hidden="true">
            <Icon className="size-5" />
          </span>
          <div className="min-w-0 space-y-1.5">
            <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{label}</p>
            {badges ? <div className="flex flex-wrap gap-2 text-xs">{badges}</div> : null}
            {meta ? <div className="text-sm text-muted-foreground">{meta}</div> : null}
          </div>
        </div>
        {primary ? <div className="shrink-0">{primary}</div> : null}
      </div>
      {children}
    </section>
  );
}
