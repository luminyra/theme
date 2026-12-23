import { useTranslation } from "react-i18next";

import { Skeleton } from "./ui/skeleton";

// Booting stands in for the shell while the configuration and a saved
// session are checked.
export function Booting() {
  const { t } = useTranslation();
  return (
    <main className="grid min-h-svh bg-sidebar max-md:grid-rows-[4rem_1fr] md:grid-cols-[18rem_1fr]">
      <Said>{t("common.loading")}</Said>
      <div className="hidden flex-col gap-4 px-7 py-5 md:flex">
        <Skeleton className="mb-4 h-7 w-24 bg-on-field/15" />
        {Array.from({ length: 8 }, (_, i) => (
          <Skeleton key={i} className="h-5 w-36 bg-on-field/15" />
        ))}
      </div>
      <div className="bg-background max-md:row-start-2 md:torn">
        <div className="mx-auto w-full max-w-[82rem] p-4 sm:p-6 lg:px-12 lg:pt-20">
          <Skeleton className="h-64 rounded-3xl bg-ticket" />
          <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
            {Array.from({ length: 4 }, (_, i) => (
              <Skeleton key={i} className="h-24" />
            ))}
          </div>
          <Skeleton className="mt-4 h-56" />
        </div>
      </div>
    </main>
  );
}

// Leaving is the field alone, while the browser is on its way to ward's login
// page; label says so to a screen reader.
export function Leaving({ label }: { label?: string }) {
  const { t } = useTranslation();
  return (
    <main className="min-h-svh bg-field">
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
