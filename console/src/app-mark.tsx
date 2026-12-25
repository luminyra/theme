import { useCallback, useState } from "react";
import { cn } from "cn";

import { iconSet } from "./lib/apps";
import { initials, tintOf } from "./lib/avatar";

const sizes = {
  xs: { box: "size-5 rounded-md text-[0.6rem]", px: 20 },
  sm: { box: "size-7 rounded-lg text-xs", px: 28 },
  md: { box: "size-10 rounded-xl text-sm", px: 40 },
  lg: { box: "size-12 rounded-xl text-lg", px: 48 },
} as const;

// AppMark stands for an app: its icon, or the letters of its name on a tint.
// The tint is by its ID, unless the console has an order to give tints by.
//
// The letters also stand there while the icon is on its way and when it cannot
// be had, in a box of the same size, and an icon the browser has is there from
// the first paint. When an app gets another icon, the one before stays until
// the new one is there.
//
// It is an image with the app's name. beside marks one that has the name
// written next to it, which would be read out twice.
export function AppMark({ id, name, icon, size = "md", tint, beside = false, className }: { id: string; name: string; icon?: string; size?: keyof typeof sizes; tint?: string; beside?: boolean; className?: string }) {
  const [shown, setShown] = useState(false);
  const arrive = useCallback((img: HTMLImageElement) => {
    setShown(img.complete && img.naturalWidth > 0);
    return () => setShown(false);
  }, []);
  return (
    <span
      {...(beside ? { "aria-hidden": true } : { role: "img", "aria-label": name })}
      data-icon={icon ? (shown ? "shown" : "missing") : undefined}
      className={cn("relative grid shrink-0 place-items-center overflow-hidden font-semibold", sizes[size].box, shown ? "bg-white" : (tint ?? tintOf(id)), className)}
    >
      {!shown && initials(name)}
      {icon && (
        <img
          ref={arrive}
          src={icon}
          srcSet={iconSet(icon)}
          sizes={`${sizes[size].px}px`}
          alt=""
          decoding="sync"
          draggable={false}
          referrerPolicy="no-referrer"
          onLoad={() => setShown(true)}
          onError={() => setShown(false)}
          className={cn("absolute inset-0 size-full object-cover", !shown && "invisible")}
        />
      )}
      {shown && <span className="absolute inset-0 rounded-[inherit] inset-ring inset-ring-black/10 dark:inset-ring-white/15" />}
    </span>
  );
}
