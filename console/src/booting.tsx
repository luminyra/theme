import { useTranslation } from "react-i18next";

import { Skeleton } from "./ui/skeleton";

// Booting stands in for the shell while the configuration and a saved
// session are checked.
export function Booting() {
  const { t } = useTranslation();
  return (
    <main className="grid min-h-svh max-md:grid-rows-[3.5rem_1fr] md:grid-cols-[15rem_1fr] md:grid-rows-[3.5rem_1fr]">
      <Said>{t("common.loading")}</Said>
      <div className="row-span-2 hidden flex-col gap-4 border-r bg-sidebar px-5 md:flex">
        <div className="mb-1 flex h-14 items-center">
          <Skeleton className="h-7 w-24" />
        </div>
        {Array.from({ length: 8 }, (_, i) => (
          <Skeleton key={i} className="h-4.5 w-32" />
        ))}
      </div>
      <div className="flex items-center justify-between border-b bg-sidebar px-4 sm:px-6 lg:px-8">
        <Skeleton className="h-8 w-40 sm:w-64" />
        <Skeleton className="size-8 rounded-full" />
      </div>
      <div className="mx-auto w-full max-w-[82rem] p-4 sm:p-6 lg:px-8">
        <Skeleton className="h-9 w-40" />
        <Skeleton className="mt-2 h-4 w-72 max-w-full" />
        <div className="mt-6 flex flex-col gap-5">
          {["h-52", "h-72"].map((h) => (
            <div key={h} className={`flex flex-col gap-4 rounded-xl border bg-card p-5 ${h}`}>
              <Skeleton className="h-5 w-32" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-3/4" />
            </div>
          ))}
        </div>
      </div>
    </main>
  );
}

// Leaving is the page's color alone, while the browser is on its way to
// ward's login page, which has the same; label says so to a screen reader.
export function Leaving({ label }: { label?: string }) {
  const { t } = useTranslation();
  return (
    <main className="min-h-svh bg-background">
      <Said>{label ?? t("login.leaving")}</Said>
    </main>
  );
}

// Said is the page's heading for a screen reader, read out as it appears.
function Said({ children }: { children: string }) {
  return (
    <div role="status" className="sr-only">
      <h1>{children}</h1>
    </div>
  );
}
