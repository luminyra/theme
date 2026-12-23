import { createContext, type ReactNode, useCallback, useContext, useEffect, useState } from "react";
import { flushSync } from "react-dom";

import { type Accent, defaultAccent, readAccent } from "./lib/accent";
import { keepScheme, openLook, pickedScheme, read, type Scheme } from "./lib/look";

export type Theme = Scheme;

const hex = /^#[0-9a-f]{6}$/i;
export const defaultCustom = "#6366f1";

interface ThemeState {
  theme: Theme;
  setTheme: (theme: Theme) => void;
  accent: Accent;
  setAccent: (accent: Accent) => void;
  // custom is the custom color; setCustom picks it and the custom accent,
  // at once, so that a color picker previews as it is dragged.
  custom: string;
  setCustom: (color: string) => void;
}

const ThemeContext = createContext<ThemeState | null>(null);

// apply sets the .light or .dark class a picked scheme forces; the system
// scheme sets neither and Luminyra's tokens follow the system.
function apply(theme: Theme) {
  const root = document.documentElement;
  root.classList.remove("light", "dark");
  if (theme !== "system") root.classList.add(theme);
}

// applyAccent sets data-accent on <html> (none for the default) and the
// custom color as a CSS variable through the DOM, which the CSP allows.
function applyAccent(accent: Accent, custom: string) {
  const root = document.documentElement;
  if (accent === defaultAccent) delete root.dataset.accent;
  else root.dataset.accent = accent;
  root.style.setProperty("--accent-custom", custom);
}

// The color picked is kept in the browser under the product's name, as the
// scheme is (lib/look).
const accentKey = (name: string) => `${name}.theme-color`;
const customKey = (name: string) => `${name}.accent.custom`;

function savedAccent(name: string): Accent {
  return readAccent(read(accentKey(name)));
}

function savedCustom(name: string): string {
  const c = read(customKey(name));
  return c && hex.test(c) ? c : defaultCustom;
}

// startTheme applies the picked scheme and color. A console calls it as its
// script starts, before anything renders, so that a dark console never paints
// light first. (The CSP allows no inline script in index.html to do it
// earlier.)
export function startTheme(name: string) {
  openLook(name);
  apply(pickedScheme() ?? "system");
  applyAccent(savedAccent(name), savedCustom(name));
}

function isDark(theme: Theme): boolean {
  return theme === "dark" || (theme === "system" && matchMedia("(prefers-color-scheme: dark)").matches);
}

// ThemeProvider follows the system's color scheme unless one is picked. A
// change of scheme or color fades from the old look to the new (console.css
// times it). Browsers without view transitions, and systems that ask for
// reduced motion, switch at once.
export function ThemeProvider({ name, children }: { name: string; children: ReactNode }) {
  const [theme, setState] = useState<Theme>(() => pickedScheme() ?? "system");
  const [accent, setAccentState] = useState<Accent>(() => savedAccent(name));
  const [custom, setCustomState] = useState(() => savedCustom(name));
  useEffect(() => {
    applyAccent(accent, custom);
    localStorage.setItem(accentKey(name), accent);
    localStorage.setItem(customKey(name), custom);
  }, [name, accent, custom]);
  const setAccent = useCallback(
    (next: Accent) =>
      fade(() => {
        setAccentState(next);
        applyAccent(next, savedCustom(name));
      }),
    [name],
  );
  const setCustom = useCallback((color: string) => {
    if (!hex.test(color)) return;
    setCustomState(color);
    setAccentState("custom");
  }, []);
  useEffect(() => {
    apply(theme);
  }, [theme]);
  const setTheme = useCallback(
    (next: Theme) => {
      keepScheme(next);
      if (isDark(next) === isDark(theme)) {
        setState(next);
        return;
      }
      fade(() => {
        setState(next);
        apply(next);
      });
    },
    [theme],
  );
  return <ThemeContext value={{ theme, setTheme, accent, setAccent, custom, setCustom }}>{children}</ThemeContext>;
}

// fade plays change as a view transition.
function fade(change: () => void) {
  if (!document.startViewTransition || matchMedia("(prefers-reduced-motion: reduce)").matches) change();
  else document.startViewTransition(() => flushSync(change));
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) throw new Error("useTheme must be used within a ThemeProvider");
  return context;
}
