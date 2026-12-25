import { Check, ChevronsUpDown } from "lucide-react";
import { useSyncExternalStore } from "react";
import { useTranslation } from "react-i18next";

import { useProduct } from "./console";
import { namedConsoles, onConsoles, products, type Sibling } from "./lib/products";
import { DropdownMenu, DropdownMenuContent, DropdownMenuGroup, DropdownMenuItem, DropdownMenuLabel, DropdownMenuTrigger } from "./ui/dropdown-menu";

// useConsoles is the deployment's consoles, this one among them, or none when
// config.json names no other.
export function useConsoles(): Sibling[] {
  const { name } = useProduct();
  const all = useSyncExternalStore(onConsoles, namedConsoles);
  return all.some((c) => c.name !== name) ? all : [];
}

export function ConsoleLogo({ name, className = "size-7" }: { name: Sibling["name"]; className?: string }) {
  return <img src={products[name].logo} alt="" width={28} height={28} className={`${className} shrink-0 rounded-[22%] ring-1 ring-foreground/10`} />;
}

// ConsoleSwitcher leads from one console of the deployment to another. The
// command palette lists them too, for when the sidebar is only icons.
export function ConsoleSwitcher() {
  const { t } = useTranslation();
  const { name } = useProduct();
  const consoles = useConsoles();
  if (consoles.length === 0) return null;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger aria-label={t("consoles.switch")} className="ml-auto grid size-8 shrink-0 place-items-center rounded-lg text-sidebar-muted outline-sidebar-ring transition-colors hover:bg-sidebar-foreground/5 hover:text-sidebar-foreground focus-visible:outline-2 group-data-[collapsible=icon]:hidden">
        <ChevronsUpDown className="size-4" aria-hidden="true" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" sideOffset={8} className="w-60">
        <DropdownMenuGroup>
          <DropdownMenuLabel>{t("consoles.label")}</DropdownMenuLabel>
          {consoles.map((c) => (
            <DropdownMenuItem key={c.name} className="gap-2.5" render={<a href={c.name === name ? "#/" : c.href} aria-current={c.name === name ? "true" : undefined} />}>
              <ConsoleLogo name={c.name} />
              <span className="flex min-w-0 flex-col leading-tight">
                <span className="font-medium">{c.name}</span>
                <span className="truncate text-xs text-muted-foreground">{t(`consoles.about.${c.name}`)}</span>
              </span>
              {c.name === name && <Check className="ml-auto" aria-hidden="true" />}
            </DropdownMenuItem>
          ))}
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
