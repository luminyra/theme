import { X } from "lucide-react";
import { type ReactNode, useId, useState } from "react";
import { cn } from "cn";

// A comma or a space ends a name in a list kept as text. In one kept as an
// array a name may hold spaces, such as a city's, and a comma or a line ends it.
const ends = { text: /[,\s]+/, names: /[,\n]+/ };

// TagInput edits a list of names as chips: Enter, comma or space adds
// what is typed, Backspace on an empty field takes the last chip back,
// and suggestions under the field add a known name with one click. The
// value is an array, or the list as comma-separated text. show writes a name that stands for something, such as * for all.
export function TagInput<T extends string | string[]>({ id, value, onChange, placeholder, suggestions = [], mono, disabled, show, "aria-label": label, "aria-invalid": invalid, "aria-describedby": describedBy }: { id?: string; value: T; onChange: (value: T) => void; placeholder?: string; suggestions?: { value: string; label?: string }[]; mono?: boolean; disabled?: boolean; show?: (tag: string) => ReactNode; "aria-label"?: string; "aria-invalid"?: boolean; "aria-describedby"?: string }) {
  const [draft, setDraft] = useState("");
  const listId = useId();
  const end = typeof value === "string" ? ends.text : ends.names;
  const splitList = (text: string) => text.split(end).map((name) => name.trim()).filter(Boolean);
  const tags: string[] = Array.isArray(value) ? value : splitList(value);
  const set = (next: string[]) => {
    const names = [...new Set(next)];
    onChange((typeof value === "string" ? names.join(", ") : names) as T);
  };
  const add = (text: string) => {
    const more = splitList(text);
    if (more.length) set([...tags, ...more]);
    setDraft("");
  };
  const offered = disabled ? [] : suggestions.filter((s) => !tags.includes(s.value) && (!draft || s.value.toLowerCase().includes(draft.toLowerCase()))).slice(0, 8);
  return (
    <div className="flex flex-col gap-2">
      <div
        className={cn("control flex min-h-10 flex-wrap items-center gap-1.5 px-1.5 py-1", !disabled && "cursor-text")}
        onClick={(e) => (e.currentTarget.querySelector("input") as HTMLInputElement | null)?.focus()}
      >
        {tags.map((tag) => (
          <span key={tag} className={cn("inline-flex h-7 items-center gap-1 rounded-lg bg-muted pl-2.5 text-sm", disabled ? "pr-2.5" : "pr-1", mono && "font-mono text-[13px]")}>
            {show ? show(tag) : tag}
            {!disabled && (
              <button type="button" aria-label={`× ${tag}`} className="grid size-5 place-items-center rounded text-muted-foreground hover:bg-background hover:text-foreground" onClick={() => set(tags.filter((x) => x !== tag))}>
                <X className="size-3.5" />
              </button>
            )}
          </span>
        ))}
        <input
          id={id}
          value={draft}
          disabled={disabled}
          aria-label={label}
          aria-invalid={invalid}
          aria-describedby={[describedBy, offered.length && listId].filter(Boolean).join(" ") || undefined}
          placeholder={tags.length ? "" : placeholder}
          spellCheck={false}
          autoComplete="off"
          className={cn("h-7 min-w-28 flex-1 bg-transparent px-2 outline-none placeholder:text-muted-foreground placeholder:opacity-100", mono && "font-mono md:pointer-fine:text-[13px]")}
          onBlur={() => {
            if (draft.trim()) add(draft);
          }}
          onChange={(e) => {
            const v = e.target.value;
            if (end.test(v.slice(-1))) add(v);
            else setDraft(v);
          }}
          onPaste={(e) => {
            const text = e.clipboardData.getData("text");
            if (end.test(text.trim())) {
              e.preventDefault();
              add(draft + text);
            }
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              if (draft.trim()) add(draft);
            } else if (e.key === "Backspace" && draft === "" && tags.length) {
              e.preventDefault();
              setDraft(tags[tags.length - 1]);
              set(tags.slice(0, -1));
            }
          }}
        />
      </div>
      {offered.length > 0 && (
        <div id={listId} className="flex flex-wrap gap-1.5">
          {offered.map((s) => (
            <button key={s.value} type="button" className={cn("h-7 rounded-md border border-dashed px-2 text-xs text-muted-foreground outline-ring hover:border-solid hover:bg-muted hover:text-foreground focus-visible:outline-2", mono && "font-mono")} onMouseDown={(e) => e.preventDefault()} onClick={() => add(s.value)}>
              + {s.label ?? s.value}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
