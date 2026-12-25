import { createContext, type ReactNode, useCallback, useContext, useEffect, useState } from "react";

import { type Accent, defaultAccent, readCustom } from "./lib/accent";
import { fade } from "./lib/fade";
import { ownAccent } from "./lib/products";
import { keepAccent, keepScheme, onLook, openLook, pickedAccent, pickedScheme, type Scheme } from "./lib/look";

export type Theme = Scheme;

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

// own is the theme color of this console's own.
let own: Accent = "blue";

// applyAccent sets data-accent on <html> (none for blue, which the theme has
// by itself) and the custom color as a CSS variable through the DOM, which the
// CSP allows.
function applyAccent({ accent, custom }: { accent: Accent; custom: string }) {
  const root = document.documentElement;
  const shown = accent === defaultAccent ? own : accent;
  if (shown === "blue") delete root.dataset.accent;
  else root.dataset.accent = shown;
  root.style.setProperty("--accent-custom", custom);
}

// startTheme applies the picked scheme and color. A console calls it as its
// script starts, before anything renders, so that a dark console never paints
// light first. (The CSP allows no inline script in index.html to do it
// earlier.)
export function startTheme(name: string) {
  openLook(name);
  own = ownAccent(name);
  apply(pickedScheme() ?? "system");
  applyAccent(pickedAccent());
}

function isDark(theme: Theme): boolean {
  return theme === "dark" || (theme === "system" && matchMedia("(prefers-color-scheme: dark)").matches);
}

// ThemeProvider follows the system's color scheme unless one is picked. A
// change of scheme or color fades from the old look to the new (console.css
// times it). Browsers without view transitions, and systems that ask for
// reduced motion, switch at once.
export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setState] = useState<Theme>(() => pickedScheme() ?? "system");
  const [color, setColor] = useState(pickedAccent);
  useEffect(() => applyAccent(color), [color]);
  const setAccent = useCallback((accent: Accent) => {
    keepAccent(accent, accent === "custom" ? pickedAccent().custom : undefined);
    fade(() => {
      setColor(pickedAccent());
      applyAccent(pickedAccent());
    });
  }, []);
  const setCustom = useCallback((custom: string) => {
    if (!readCustom(custom)) return;
    keepAccent("custom", custom);
    setColor({ accent: "custom", custom });
  }, []);
  useEffect(() => {
    apply(theme);
  }, [theme]);
  useEffect(() => onLook(() => {
    setState(pickedScheme() ?? "system");
    // The same color is the same state: nothing is drawn again for it.
    setColor((now) => {
      const next = pickedAccent();
      return next.accent === now.accent && next.custom === now.custom ? now : next;
    });
  }), []);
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
  return <ThemeContext value={{ theme, setTheme, ...color, setAccent, setCustom }}>{children}</ThemeContext>;
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (!context) throw new Error("useTheme must be used within a ThemeProvider");
  return context;
}

// ownColor is the color that stands for "own" in this console.
export const ownColor = () => own;
