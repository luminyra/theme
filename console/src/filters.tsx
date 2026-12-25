import { DatePicker, DateRangePicker } from "./date-picker";
import { type Option, SelectDropdown } from "./select-dropdown";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import { InputGroup, InputGroupAddon, InputGroupInput } from "./ui/input-group";
import { cn } from "cn";
import { Search, SlidersHorizontal, X } from "lucide-react";
import { type ReactNode, useEffect, useId, useRef, useState } from "react";
import { useTranslation } from "react-i18next";

// Filters is the line over a list that narrows it, as low as the search box of
// a DataTable. The filters are in the page's address, so a list can be linked
// to and survives a reload. quick, a Segmented of what is looked for most,
// comes first and actions, such as an export, last. On a phone only quick and
// the search show, and the others once asked for.
export function Filters({ quick, search, children, active, onClear, actions }: { quick?: ReactNode; search?: ReactNode; children?: ReactNode; active: boolean; onClear: () => void; actions?: ReactNode }) {
  const { t } = useTranslation();
  const [open, setOpen] = useState(false);
  return (
    <div role="search" className="flex flex-wrap items-center gap-2 border-b px-4 py-2.5 sm:px-5">
      {quick}
      {search}
      {children && (
        <>
          <Button size="sm" variant="outline" aria-expanded={open} className="sm:hidden" onClick={() => setOpen(!open)}>
            <SlidersHorizontal data-icon="inline-start" />
            {t("filters.more")}
          </Button>
          <div className={cn("contents", !open && "max-sm:hidden")}>{children}</div>
        </>
      )}
      {active && (
        <Button size="sm" variant="quiet" onClick={onClear}>
          <X data-icon="inline-start" />
          {t("filters.clear")}
        </Button>
      )}
      {actions && <div className="ml-auto flex items-center gap-2">{actions}</div>}
    </div>
  );
}

const anyValue = "any";

// FilterField holds a filter that is none of those below. Its label is read out
// alone: the filter says by itself what it is of, as by a placeholder.
export function FilterField({ id, label, className, children }: { id: string; label: string; className?: string; children: ReactNode }) {
  return (
    <div className={cn("min-w-0 max-sm:min-w-[calc(50%-0.25rem)] max-sm:flex-1", className)}>
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      {children}
    </div>
  );
}

// PickFilter narrows a list to one of a few values, or none.
export function PickFilter({ label, value, items, onChange }: { label: string; value: string | undefined; items: Option[]; onChange: (value: string | undefined) => void }) {
  const { t } = useTranslation();
  const id = useId();
  return (
    <FilterField id={id} label={label}>
      <SelectDropdown id={id} size="sm" className="sm:w-auto sm:max-w-56" value={value ?? anyValue} items={[{ value: anyValue, label: t("filters.anyOf", { name: label }) }, ...items]} onChange={(v) => onChange(v === anyValue ? undefined : v)} />
    </FilterField>
  );
}

// TextFilter narrows a list to what is typed, once the typing pauses.
export function TextFilter({ label, value, placeholder, onChange, search, className }: { label: string; value: string | undefined; placeholder?: string; onChange: (value: string | undefined) => void; search?: boolean; className?: string }) {
  const id = useId();
  const [text, setText] = useState(value ?? "");
  const typed = useRef(value ?? "");
  // The address changed by itself, as by Back or by clearing the filters.
  useEffect(() => {
    if ((value ?? "") !== typed.current) {
      typed.current = value ?? "";
      setText(value ?? "");
    }
  }, [value]);
  const commit = (v: string) => {
    if (v.trim() === typed.current) return;
    typed.current = v.trim();
    onChange(typed.current || undefined);
  };
  const latest = useRef(commit);
  latest.current = commit;
  useEffect(() => {
    const timer = setTimeout(() => latest.current(text), 400);
    return () => clearTimeout(timer);
  }, [text]);
  const props = { id, value: text, placeholder: placeholder ?? label, maxLength: 256, spellCheck: false, autoComplete: "off", onChange: (e: React.ChangeEvent<HTMLInputElement>) => setText(e.target.value), onKeyDown: (e: React.KeyboardEvent) => e.key === "Enter" && commit(text) };
  return (
    <FilterField id={id} label={label} className={cn(search && "max-sm:min-w-full sm:w-64", className)}>
      {search ? (
        <InputGroup className="h-8">
          <InputGroupAddon>
            <Search />
          </InputGroupAddon>
          <InputGroupInput {...props} />
        </InputGroup>
      ) : (
        <Input {...props} className="h-8 sm:w-36" />
      )}
    </FilterField>
  );
}

// DayFilter narrows a list to a day on, or up to one.
export function DayFilter({ label, value, min, max, onChange }: { label: string; value: string | undefined; min?: string; max?: string; onChange: (value: string | undefined) => void }) {
  const id = useId();
  return (
    <FilterField id={id} label={label}>
      <DatePicker id={id} size="sm" className="sm:w-40" value={value ?? ""} min={min} max={max} clearable placeholder={label} onChange={(day) => onChange(day || undefined)} />
    </FilterField>
  );
}

// RangeFilter narrows a list to a range of days, both ends included.
export function RangeFilter({ label, from, to, max, onChange }: { label: string; from: string | undefined; to: string | undefined; max?: string; onChange: (from?: string, to?: string) => void }) {
  const id = useId();
  return (
    <FilterField id={id} label={label} className="max-sm:min-w-full">
      <DateRangePicker id={id} size="sm" className="sm:w-52" from={from} to={to} max={max} clearable placeholder={label} onChange={onChange} />
    </FilterField>
  );
}
