import { createContext, type ReactNode, useCallback, useContext, useEffect, useState } from "react";
import { flushSync } from "react-dom";

import { type Accent, defaultAccent, readAccent } from "./lib/accent";

export type Theme = "system" | "light" | "dark";

const hex = /^#[0-9a-f]{6}$/i;
export const defaultCustom = "#6366f1";

type SetTheme = (theme: Theme, from?: { x: number; y: number }) => void;

type SetAccent = (accent: Accent, from?: { x: number; y: number }) => void;

interface ThemeState {
  theme: Theme;
  setTheme: SetTheme;
  accent: Accent;
  setAccent: SetAccent;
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

function read(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

// What is picked is kept in the browser under the product's name.
const schemeKey = (name: string) => `${name}.scheme`;
const accentKey = (name: string) => `${name}.theme-color`;
const customKey = (name: string) => `${name}.accent.custom`;

function savedAccent(name: string): Accent {
  return readAccent(read(accentKey(name)));
}

function savedCustom(name: string): string {
  const c = read(customKey(name));
  return c && hex.test(c) ? c : defaultCustom;
}

// saved is the scheme picked before, or the system's.
function savedTheme(name: string): Theme {
  const s = read(schemeKey(name));
  return s === "light" || s === "dark" ? s : "system";
}

// startTheme applies the picked scheme and color. A console calls it as its
// script starts, before anything renders, so that a dark console never paints
// light first. (The CSP allows no inline script in index.html to do it
// earlier.)
export function startTheme(name: string) {
  apply(savedTheme(name));
  applyAccent(savedAccent(name), savedCustom(name));
}

function isDark(theme: Theme): boolean {
  return theme === "dark" || (theme === "system" && matchMedia("(prefers-color-scheme: dark)").matches);
}

// ThemeProvider follows the system's color scheme unless one is picked.
// A change that flips light and dark is played as a view transition: the
// new scheme grows in a circle from where it was picked, or from the top
// right corner, where the toggle is. Browsers without view transitions,
// and systems that ask for reduced motion, switch at once. The animation
// runs through the Web Animations API, which the console's CSP allows.
export function ThemeProvider({ name, children }: { name: string; children: ReactNode }) {
  const [theme, setState] = useState<Theme>(() => savedTheme(name));
  const [accent, setAccentState] = useState<Accent>(() => savedAccent(name));
  const [custom, setCustomState] = useState(() => savedCustom(name));
  useEffect(() => {
    applyAccent(accent, custom);
    localStorage.setItem(accentKey(name), accent);
    localStorage.setItem(customKey(name), custom);
  }, [name, accent, custom]);
  // A new color grows in a circle from where it was picked, as a scheme does.
  const setAccent = useCallback<SetAccent>((next, from) => {
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!document.startViewTransition || still || !from) {
      setAccentState(next);
      return;
    }
    reveal(from, () => {
      flushSync(() => setAccentState(next));
      applyAccent(next, savedCustom(name));
    });
  }, [name]);
  const setCustom = useCallback((color: string) => {
    if (!hex.test(color)) return;
    setCustomState(color);
    setAccentState("custom");
  }, []);
  useEffect(() => {
    apply(theme);
    localStorage.setItem(schemeKey(name), theme);
  }, [name, theme]);
  const setTheme = useCallback<SetTheme>(
    (next, from) => {
      const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (!document.startViewTransition || still || isDark(next) === isDark(theme)) {
        setState(next);
        return;
      }
      reveal(from ?? { x: innerWidth - 40, y: 36 }, () => {
        flushSync(() => setState(next));
        apply(next);
      });
    },
    [theme],
  );
  return <ThemeContext value={{ theme, setTheme, accent, setAccent, custom, setCustom }}>{children}</ThemeContext>;
}

// reveal plays change as a view transition: the new look grows in a
// circle from a point.
function reveal({ x, y }: { x: number; y: number }, change: () => void) {
  const r = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
  const transition = document.startViewTransition(change);
  void transition.ready.then(() => {
    document.documentElement.animate(
      { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${r}px at ${x}px ${y}px)`] },
      { duration: 520, easing: "cubic-bezier(0.4, 0, 0.2, 1)", pseudoElement: "::view-transition-new(root)" },
    );
  });
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) throw new Error("useTheme must be used within a ThemeProvider");
  return context;
}
