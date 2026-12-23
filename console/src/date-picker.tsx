import { cn } from "cn";
import { CalendarDays, X } from "lucide-react";
import { type ComponentProps, type ReactNode, type Ref, useId, useRef, useState } from "react";
import type { DateRange, Locale } from "react-day-picker";
import { enUS, zhCN } from "react-day-picker/locale";
import { useTranslation } from "react-i18next";

import { fromDay, readTime, toDay, writeDay, writeDays } from "./lib/days";
import { useMediaQuery } from "./lib/use-media-query";
import { Button } from "./ui/button";
import { Calendar } from "./ui/calendar";
import { Input } from "./ui/input";
import { Popover, PopoverContent, PopoverTrigger } from "./ui/popover";

function useCalendarLocale(): Locale {
  const { i18n } = useTranslation();
  return i18n.resolvedLanguage?.startsWith("zh") ? zhCN : enUS;
}

// Days that may be picked, both ends included.
const outside = (min?: string, max?: string) => [...(min ? [{ before: fromDay(min) }] : []), ...(max ? [{ after: fromDay(max) }] : [])];

interface TriggerProps {
  ref?: Ref<HTMLButtonElement>;
  id?: string;
  size?: "sm" | "default";
  disabled?: boolean;
  onBlur?: () => void;
  "aria-label"?: string;
  "aria-invalid"?: boolean;
  "aria-describedby"?: string;
}

// Trigger is the field that opens a calendar. Its label names it, and what is
// picked describes it.
function Trigger({ empty, clearable, children, "aria-describedby": describedBy, size = "default", ...props }: TriggerProps & { empty: boolean; clearable: boolean; children: ReactNode }) {
  const picked = useId();
  return (
    <PopoverTrigger
      {...props}
      type="button"
      aria-describedby={[picked, describedBy].filter(Boolean).join(" ")}
      className={cn("control flex h-10 w-full items-center gap-2 px-3 text-left whitespace-nowrap", size === "sm" && "h-8", clearable && "pr-9")}
    >
      <CalendarDays className="size-4 shrink-0 text-muted-foreground" />
      <span id={picked} className={cn("truncate tabular-nums", empty && "text-muted-foreground")}>
        {children}
      </span>
    </PopoverTrigger>
  );
}

// Clear goes once nothing is picked, and leaves the focus on the field.
function Clear({ onClick }: { onClick: () => void }) {
  const { t } = useTranslation();
  return (
    <Button variant="quiet" size="icon-xs" aria-label={t("common.clear")} onClick={(e) => { e.currentTarget.parentElement?.querySelector<HTMLElement>("[data-slot=popover-trigger]")?.focus(); onClick(); }} className="absolute top-1/2 right-2 -translate-y-1/2 pointer-coarse:size-9">
      <X />
    </Button>
  );
}

const calendar = "[--cell-size:--spacing(8)] pointer-coarse:[--cell-size:--spacing(10)]";

// DatePicker picks a day, as YYYY-MM-DD, or none, from a calendar that
// speaks the console's language. min and max are the first and last day it
// takes.
export function DatePicker({ value, onChange, min, max, placeholder, clearable = false, className, ...trigger }: TriggerProps & { value: string; onChange: (day: string) => void; min?: string; max?: string; placeholder?: string; clearable?: boolean; className?: string }) {
  const { t } = useTranslation();
  const locale = useCalendarLocale();
  const [open, setOpen] = useState(false);
  const popup = useRef<HTMLDivElement>(null);
  const day = value ? fromDay(value) : undefined;
  const year = new Date().getFullYear();
  const clear = clearable && !!value && !trigger.disabled;
  return (
    <div className={cn("relative", className)}>
      <Popover open={open} onOpenChange={setOpen}>
        <Trigger {...trigger} empty={!value} clearable={clear}>
          {value ? writeDays(value, value, locale.code) : (placeholder ?? t("dates.pick"))}
        </Trigger>
        <PopoverContent aria-label={trigger["aria-label"] ?? placeholder ?? t("dates.pick")} ref={popup} initialFocus={() => popup.current?.querySelector<HTMLElement>("[role=grid] button[tabindex='0']") ?? true} className="w-auto p-0" align="start">
          <Calendar
            mode="single"
            captionLayout="dropdown"
            startMonth={min ? fromDay(min) : new Date(year - 10, 0)}
            endMonth={max ? fromDay(max) : new Date(year + 10, 11)}
            className={calendar}
            locale={locale}
            selected={day}
            defaultMonth={day ?? (max && max < toDay(new Date()) ? fromDay(max) : undefined)}
            disabled={outside(min, max)}
            onSelect={(d) => {
              if (d) onChange(toDay(d));
              setOpen(false);
            }}
          />
        </PopoverContent>
      </Popover>
      {clear && <Clear onClick={() => onChange("")} />}
    </div>
  );
}

// DateRangePicker picks a range of days, both ends included, or none.
export function DateRangePicker({ from, to, onChange, min, max, placeholder, clearable = false, className, ...trigger }: TriggerProps & { from?: string; to?: string; onChange: (from?: string, to?: string) => void; min?: string; max?: string; placeholder?: string; clearable?: boolean; className?: string }) {
  const { t } = useTranslation();
  const locale = useCalendarLocale();
  const wide = useMediaQuery("(min-width: 640px)");
  const [open, setOpen] = useState(false);
  const popup = useRef<HTMLDivElement>(null);
  const [draft, setDraft] = useState<DateRange>();
  const chosen = from || to ? { from: from ? fromDay(from) : undefined, to: to ? fromDay(to) : undefined } : undefined;
  const clear = clearable && !!chosen && !trigger.disabled;
  // Two months end with the last that may be picked from.
  const last = max && max <= toDay(new Date()) ? fromDay(max) : undefined;
  const before = last && new Date(last.getFullYear(), last.getMonth() - (wide ? 1 : 0));
  const write = (day: string) => writeDay(day, locale.code);
  const written = from && to ? writeDays(from, to, locale.code) : from ? t("dates.since", { day: write(from) }) : to ? t("dates.until", { day: write(to) }) : (placeholder ?? t("dates.pick"));
  return (
    <div className={cn("relative", className)}>
      <Popover
        open={open}
        onOpenChange={(next) => {
          setDraft(undefined);
          setOpen(next);
        }}
      >
        <Trigger {...trigger} empty={!chosen} clearable={clear}>
          {written}
        </Trigger>
        <PopoverContent aria-label={trigger["aria-label"] ?? t("dates.pick")} ref={popup} initialFocus={() => popup.current?.querySelector<HTMLElement>("[role=grid] button[tabindex='0']") ?? true} className="w-auto p-0" align="start">
          <Calendar
            mode="range"
            className={calendar}
            locale={locale}
            numberOfMonths={wide ? 2 : 1}
            defaultMonth={chosen?.from ?? chosen?.to ?? before}
            selected={draft ?? (chosen && { from: chosen.from ?? chosen.to, to: chosen.to ?? chosen.from })}
            disabled={outside(min, max)}
            onSelect={(range, day) => {
              // The first click starts a new range; the second ends it.
              if (!draft) {
                setDraft({ from: day, to: undefined });
                return;
              }
              const start = range?.from ?? day;
              onChange(toDay(start), toDay(range?.to ?? start));
              setDraft(undefined);
              setOpen(false);
            }}
          />
        </PopoverContent>
      </Popover>
      {clear && <Clear onClick={() => onChange()} />}
    </div>
  );
}

// DateTimePicker picks a day and a time of it, as YYYY-MM-DDTHH:MM in the
// browser's zone, or none. A day starts at midnight until a time is typed.
export function DateTimePicker({ value, onChange, className, ...props }: Omit<ComponentProps<typeof DatePicker>, "value" | "onChange"> & { value: string; onChange: (moment: string) => void }) {
  const { t } = useTranslation();
  const [day = "", time = ""] = value.split("T");
  const [typed, setTyped] = useState<string>();
  return (
    <div className={cn("flex gap-2", className)}>
      <DatePicker {...props} className="min-w-0 flex-1" value={day} onChange={(next) => onChange(next && `${next}T${time || "00:00"}`)} />
      <Input
        aria-label={[props["aria-label"], t("dates.time")].filter(Boolean).join(", ")}
        aria-invalid={props["aria-invalid"]}
        aria-describedby={props["aria-describedby"]}
        inputMode="numeric"
        autoComplete="off"
        placeholder="00:00"
        maxLength={5}
        disabled={props.disabled || !day}
        className="w-20 shrink-0 text-center tabular-nums"
        value={typed ?? time}
        onChange={(e) => {
          setTyped(e.target.value);
          const read = readTime(e.target.value);
          if (read) onChange(`${day}T${read}`);
        }}
        onBlur={() => {
          setTyped(undefined);
          props.onBlur?.();
        }}
      />
    </div>
  );
}
