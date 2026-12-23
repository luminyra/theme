import { AppWindow, Bot, Boxes, Braces, CircleCheckBig, CreditCard, FileText, Flag, FolderKanban, Gauge, Globe, KeyRound, ListFilter, type LucideIcon, Radio, Receipt, Route, Send, Server, ShieldCheck, User, Users, Zap } from "lucide-react";
import type { CSSProperties, ReactNode } from "react";
import { cn } from "cn";

// Kinds of things a console names, each with the one icon it has everywhere.
const icons = {
  host: Globe,
  route: Route,
  cluster: Boxes,
  endpoint: Server,
  gateway: Radio,
  policy: ShieldCheck,
  limit: Gauge,
  credential: KeyRound,
  application: AppWindow,
  project: FolderKanban,
  member: User,
  provider: Server,
  model: Bot,
  event: Zap,
  template: FileText,
  channel: Send,
  flag: Flag,
  rule: ListFilter,
  segment: Users,
  value: Braces,
  order: Receipt,
  payment: CreditCard,
  result: CircleCheckBig,
} satisfies Record<string, LucideIcon>;

export type EntityKind = keyof typeof icons;

// EntityIcon is the small tile that stands before a thing's name: the icon of
// its kind, or a mark of its own such as a vendor's. color, a chart color,
// tells things of one kind apart where a chart does the same; the name beside
// it always says which it is.
export function EntityIcon({ kind, mark, color, className }: { kind: EntityKind; mark?: ReactNode; color?: string; className?: string }) {
  const Icon = icons[kind];
  return (
    <span
      aria-hidden="true"
      style={color ? ({ "--entity": color } as CSSProperties) : undefined}
      className={cn("grid size-7 shrink-0 place-items-center rounded-md [&_svg]:size-4", color ? "bg-[color-mix(in_oklab,var(--entity)_14%,transparent)] text-(--entity)" : "bg-muted text-muted-foreground", className)}
    >
      {mark ?? <Icon />}
    </span>
  );
}
