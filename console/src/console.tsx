import { CSPProvider } from "@base-ui/react/csp-provider";
import { type QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { createContext, type ReactNode, StrictMode, useContext } from "react";
import { createRoot } from "react-dom/client";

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
  // logo and cover are the product's own art in public/, beside index.html.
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

// ConsoleProvider is what every part of this package needs around it.
export function ConsoleProvider({ product, queryClient, children }: { product: Product; queryClient: QueryClient; children: ReactNode }) {
  return (
    <CSPProvider disableStyleElements>
      <QueryClientProvider client={queryClient}>
        <ProductContext value={product}>
          <ThemeProvider name={product.name}>
            <MotionProvider>
              <TooltipProvider delay={300}>
                {children}
                <Toaster position="bottom-right" />
              </TooltipProvider>
            </MotionProvider>
          </ThemeProvider>
        </ProductContext>
      </QueryClientProvider>
    </CSPProvider>
  );
}

// renderConsole draws a console into #root.
//
// The consoles run under a CSP without inline <style> or eval: Base UI
// injects no style (styles.css holds the one rule it would), and neither
// does sonner, which each console patches.
export function renderConsole(app: ReactNode, options: { product: Product; queryClient: QueryClient }) {
  createRoot(document.getElementById("root")!).render(
    <StrictMode>
      <ConsoleProvider {...options}>{app}</ConsoleProvider>
    </StrictMode>,
  );
}
