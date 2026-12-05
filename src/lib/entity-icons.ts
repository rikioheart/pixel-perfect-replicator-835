import { BookOpen, CalendarRange, CheckSquare, Flag, FolderKanban, MessageCircle, Package, PawPrint, Wallet, type LucideIcon } from "lucide-react";

/** Pictogrammes uniques par notion, partout dans l'application : un même objet = un même dessin. */
export const ENTITY_ICON = {
  project: FolderKanban,
  task: CheckSquare,
  milestone: Flag,
  guide: BookOpen,
  discussion: MessageCircle,
  material: Package,
  budget: Wallet,
  event: CalendarRange,
  activity: PawPrint,
} satisfies Record<string, LucideIcon>;

export type EntityKind = keyof typeof ENTITY_ICON;
