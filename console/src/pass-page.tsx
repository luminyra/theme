import type { ReactNode } from "react";

import { DocumentTitle, useProduct } from "./console";
import { ErrorAlert } from "./error-alert";
import { LookMenus } from "./look-menus";

// PassPage is a page before the console. It looks as ward's login page does,
// where the sign-ins happen: a white card on the cool page, its words at the
// left and the product's drawing, whole, at the right, over a line about the
// product when it has one. Under the title stand a hint and what went wrong,
// and in the page's corner the language and the scheme.
export function PassPage({ title, hint, detail, error, pitch, children }: { title: string; hint?: ReactNode; detail?: ReactNode; error?: Error | string | null; pitch?: string; children: ReactNode }) {
  const { cover } = useProduct();
  return (
    <div className="grid min-h-svh grid-rows-[auto_1fr_auto] px-4 md:px-10">
      <DocumentTitle>{title}</DocumentTitle>
      <main className="row-start-2 grid w-full animate-[console-rise_180ms_var(--ease-out-quint)] max-w-[60rem] grid-cols-1 self-start justify-self-center overflow-hidden rounded-2xl border bg-card md:min-h-[34rem] md:grid-cols-[1fr_27rem] md:self-center">
        <div className="flex w-full flex-col items-start gap-6 self-center px-5 py-7 md:mx-auto md:max-w-md md:px-9 md:py-10">
          <div>
            <h1 className="text-title">{title}</h1>
            {hint && <p className={`mt-1.5 text-pretty ${passHint}`}>{hint}</p>}
            {detail && <p className={`mt-3 text-sm ${passHint}`}>{detail}</p>}
          </div>
          <ErrorAlert error={error} />
          {children}
        </div>
        <div className="flex flex-col items-center justify-center gap-5 bg-(--lm-sheet-sunk) p-5 max-md:row-start-1 max-md:py-4 md:border-l md:p-8">
          <img src={cover} alt="" width={640} height={480} className="picture w-full max-md:w-36" />
          {pitch && <p className="max-w-sm text-center text-sm text-pretty text-muted-foreground max-md:hidden">{pitch}</p>}
        </div>
      </main>
      <div className="row-start-1 -mr-1.5 flex h-16 items-center justify-end md:-mr-6">
        <LookMenus />
      </div>
      {/* As high as the menus, so that the card stands in the middle. */}
      <div className="h-6 md:h-16" />
    </div>
  );
}

// passButton is what a PassPage asks to press.
export const passButton = "h-11 w-full rounded-lg text-base font-medium";

// passOther is another way in.
export const passOther = "h-11 w-full rounded-lg text-base shadow-none";

// passHint is a line under a PassPage's title.
export const passHint = "text-base text-muted-foreground";

// passForm is a form on a PassPage.
export const passForm = "w-full";

// passInput is a field on a PassPage.
export const passInput = "h-11 rounded-lg";
