import { MotionConfig, motion, useReducedMotion } from "motion/react";
import type { ReactNode } from "react";

// The console's own animations use Motion: freshly loaded content, the rows
// of a table and the mark of what is selected. The rest is CSS (console.css).
// All of it moves only transform and opacity, for 120 to 200 ms, and nothing
// waits for it.
// Motion sets styles through the DOM, which the CSP's style-src allows.

const duration = 0.18;
const ease = [0.22, 1, 0.36, 1] as const;

// MotionProvider sets the timing, and none when the system asks for reduced
// motion.
export function MotionProvider({ children }: { children: ReactNode }) {
  const still = useReducedMotion();
  return (
    <MotionConfig reducedMotion="user" transition={still ? { duration: 0 } : { duration, ease }}>
      {children}
    </MotionConfig>
  );
}

// FadeIn brings freshly loaded content in.
export function FadeIn({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <motion.div className={className} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }}>
      {children}
    </motion.div>
  );
}
