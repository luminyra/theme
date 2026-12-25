import { CSPProvider } from "@base-ui/react/csp-provider";
import { type QueryClient, QueryClientProvider } from "@tanstack/react-query";
import type { i18n } from "i18next";
import { createContext, type ReactNode, StrictMode, useContext } from "react";
import { createRoot } from "react-dom/client";
import { I18nextProvider } from "react-i18next";

import { MotionProvider } from "./motion";
import { ThemeProvider } from "./theme-provider";
import { Toaster } from "./ui/sonner";
import { TooltipProvider } from "./ui/tooltip";

// Product is which console this is: what the shared parts write, show and
// keep in the browser under its name.
export interface Product {
  // name is the product's, such as "ward": in the sidebar, in the tab's
  // title and in front of what the console keeps in localStorage.
  name: string;
  // logo and cover can be remote URLs or paths relative to index.html.
  logo?: string;
  cover?: string;
  // errorAction is something to do about an error, shown under it: reading
  // the page again after a conflict. done puts away the form or dialog the
  // error is in.
  errorAction?: (error: Error, done?: () => void) => ReactNode;
}

const ProductContext = createContext<Product | null>(null);

export function useProduct() {
  const product = useContext(ProductContext);
  if (!product) throw new Error("useProduct must be used within a ConsoleProvider");
  return { logo: "./logo.webp", cover: "./cover.webp", ...product };
}

// DocumentTitle names the browser's tab after the page and the product.
export function DocumentTitle({ children }: { children: string }) {
  const { name } = useProduct();
  return <title>{`${children} · ${name}`}</title>;
}

// Own is what a console has to itself on the page: its name, its texts and
// what it has read.
export interface Own {
  product: Product;
  i18n: i18n;
  queryClient: QueryClient;
}

// OwnProvider puts a console's own around its parts. An embedded console has
// one inside the page's ConsoleProvider.
export function OwnProvider({ product, i18n, queryClient, children }: Own & { children: ReactNode }) {
  return (
    <I18nextProvider i18n={i18n}>
      <QueryClientProvider client={queryClient}>
        <ProductContext value={product}>{children}</ProductContext>
      </QueryClientProvider>
    </I18nextProvider>
  );
}

// ConsoleProvider is what every part of this package needs around it, once on
// a page.
export function ConsoleProvider({ children, ...own }: Own & { children: ReactNode }) {
  return (
    <CSPProvider disableStyleElements>
      <OwnProvider {...own}>
        <ThemeProvider>
          <MotionProvider>
            <TooltipProvider delay={300}>
              {children}
              <Toaster position="bottom-right" />
            </TooltipProvider>
          </MotionProvider>
        </ThemeProvider>
      </OwnProvider>
    </CSPProvider>
  );
}

// renderConsole draws a console into #root.
//
// The consoles run under a CSP without inline <style> or eval: Base UI
// injects no style (styles.css holds the one rule it would), and neither
// does sonner, which each console patches.
export function renderConsole(app: ReactNode, options: Own) {
  createRoot(document.getElementById("root")!).render(
    <StrictMode>
      <ConsoleProvider {...options}>{app}</ConsoleProvider>
    </StrictMode>,
  );
}
