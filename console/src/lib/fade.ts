import { flushSync } from "react-dom";

// fade plays change as a view transition.
export function fade(change: () => void) {
  if (!document.startViewTransition || matchMedia("(prefers-reduced-motion: reduce)").matches) change();
  else document.startViewTransition(() => flushSync(change));
}
