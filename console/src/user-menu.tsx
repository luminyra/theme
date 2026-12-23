import { ChevronDown, LogOut } from "lucide-react";
import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";

import { MemberAvatar } from "./member-avatar";
import { DropdownMenu, DropdownMenuContent, DropdownMenuGroup, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "./ui/dropdown-menu";

// Who is the person signed in, as the user menu shows them.
export interface Who {
  name: string;
  avatar?: string;
  // line stands under the name in the top bar: a role, or the server.
  line: string;
  // details are the lines under the name in the menu.
  details: string[];
}

// UserMenu is the top bar's menu of whoever signed in: their name, the
// console's own items and signing out. The look is beside it, in LookMenus.
export function UserMenu({ who, children, onSignOut }: { who: Who; children?: ReactNode; onSignOut: () => void }) {
  const { t } = useTranslation();
  return (
    <DropdownMenu>
      <DropdownMenuTrigger className="flex items-center gap-2.5 rounded-full p-0.5 sm:pr-1 text-foreground outline-ring md:hover:opacity-90 focus-visible:outline-2">
        <MemberAvatar name={who.name} src={who.avatar} className="size-8" />
        <span className="hidden max-w-40 text-left text-sm leading-tight sm:grid">
          <span className="truncate font-medium">{who.name}</span>
          <span className="truncate text-xs font-normal text-muted-foreground">{who.line}</span>
        </span>
        <ChevronDown className="hidden size-4 text-muted-foreground sm:block" />
      </DropdownMenuTrigger>
      <DropdownMenuContent className="min-w-60 rounded-2xl p-3" side="bottom" align="end" sideOffset={14}>
        <DropdownMenuGroup>
          <DropdownMenuLabel className="flex items-center gap-3 font-normal">
            <MemberAvatar name={who.name} src={who.avatar} />
            <span className="flex min-w-0 flex-col">
              <span className="truncate font-medium text-foreground">{who.name}</span>
              {who.details.map((line) => (
                <span key={line} className="truncate text-xs">{line}</span>
              ))}
            </span>
          </DropdownMenuLabel>
          {children}
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem variant="destructive" onClick={onSignOut}>
          <LogOut />
          {t("nav.signOut")}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
