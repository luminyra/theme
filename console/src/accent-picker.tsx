import { Menu } from "@base-ui/react/menu";
import { Check, Pipette } from "lucide-react";
import { useRef } from "react";
import { useTranslation } from "react-i18next";
import { cn } from "cn";

import { ownColor, useTheme } from "./theme-provider";
import { type Accent, accents } from "./lib/accent";

// AccentPicker picks the theme color: a swatch per preset, and a last one
// that opens the system's color picker for a color of one's own. Inside a
// menu its swatches are items of that menu, which the arrow keys reach and a
// pick closes; the menu stays for a color of one's own, whose picker it holds.
export function AccentPicker({ menu = false, className }: { menu?: boolean; className?: string }) {
  const { t } = useTranslation();
  const { accent, setAccent, custom, setCustom } = useTheme();
  const input = useRef<HTMLInputElement>(null);
  const dot = menu ? "size-6" : "size-8";
  const pick = (a: Accent) => {
    if (a === "custom") {
      input.current?.click();
      return;
    }
    setAccent(a);
  };
  const Group = menu ? Menu.RadioGroup : "div";
  return (
    <Group {...(menu ? { value: accent } : { role: "radiogroup" })} aria-label={t("accent.label")} className={cn("flex flex-wrap items-center gap-2", className)}>
      {accents.map((a) => {
        const on = a === accent;
        const swatch = (
          <button
            key={a}
            type="button"
            {...(!menu && { role: "radio", "aria-checked": on })}
            aria-label={t(`accent.names.${a}`)}
            title={t(`accent.names.${a}`)}
            data-swatch={a === "own" ? ownColor() : a}
            onClick={() => pick(a)}
            className={cn(
              "relative grid shrink-0 place-items-center rounded-full bg-(--accent-fill) text-white shadow-soft ring-1 ring-black/5 ring-inset ring-offset-2 ring-offset-popover transition-[transform,box-shadow] duration-150 ease-out-quint outline-none hover:scale-110 focus-visible:ring-2 focus-visible:ring-ring active:scale-95",
              dot,
              on && "scale-110 shadow-[0_0_0_2px_var(--popover),0_0_0_4px_var(--foreground)]",
            )}
          >
            {a === "custom" && !on && <Pipette className="size-3.5 drop-shadow" />}
            {on && <Check className="size-3.5 [color:var(--accent-on,#1d2939)] drop-shadow-sm" strokeWidth={3} />}
          </button>
        );
        return menu ? <Menu.RadioItem key={a} value={a} closeOnClick={a !== "custom"} nativeButton render={swatch} /> : swatch;
      })}
      <input ref={input} type="color" className="sr-only" tabIndex={-1} aria-hidden="true" value={custom} onChange={(e) => setCustom(e.target.value)} />
    </Group>
  );
}
