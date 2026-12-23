import type { ReactNode } from "react";
import { cn } from "cn";

import { DocumentTitle } from "./console";

// PageHeader titles a page, and the document with it. icon, such as an app's
// mark, stands before the title, and badges, such as an environment, beside
// it. documentTitle names the browser's tab, if not title.
export function PageHeader({ title, documentTitle = title, titleClassName, description, actions, icon, badges }: { title: string; documentTitle?: string; titleClassName?: string; description?: ReactNode; actions?: ReactNode; icon?: ReactNode; badges?: ReactNode }) {
  return (
    <div className="mb-5 flex flex-wrap items-start justify-between gap-4 sm:flex-nowrap">
      <DocumentTitle>{documentTitle}</DocumentTitle>
      <div className="flex min-w-0 items-center gap-4">
        {icon}
        <div className="min-w-0">
          <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-2">
            <h1 className={cn("min-w-0 text-title break-words", titleClassName)}>{title}</h1>
            {badges}
          </div>
          {description && <div className="mt-0.5 max-w-2xl text-sm text-pretty text-muted-foreground">{description}</div>}
        </div>
      </div>
      <div className="flex min-h-9 flex-wrap items-center gap-2 empty:hidden sm:max-w-3/5 sm:shrink-0 sm:justify-end">
        {actions}
      </div>
    </div>
  );
}
