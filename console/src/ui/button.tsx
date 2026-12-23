import { Button as ButtonPrimitive } from "@base-ui/react/button"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "cn"

// A button that sits in a row with a field is as tall as the field. Icons are
// a shade lighter than the words. One that is off is gray and still reads; one
// that waits keeps its color and trades its icon for the spinner.
const buttonVariants = cva(
  "group/button inline-flex shrink-0 items-center justify-center rounded-lg border border-transparent text-sm font-medium whitespace-nowrap transition-[color,background-color,border-color,box-shadow,transform] duration-150 ease-out-quint outline-offset-2 outline-brand-ink select-none focus-visible:outline-2 active:not-aria-[haspopup]:scale-[0.98] disabled:pointer-events-none disabled:text-muted-foreground disabled:shadow-none [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg]:transition-[color,opacity] [&_svg:not([class*='size-'])]:size-4 has-data-[slot=spinner]:[&>svg:not([data-slot=spinner])]:hidden",
  {
    variants: {
      variant: {
        default:
          "bg-primary text-primary-foreground shadow-button hover:bg-primary-hover active:bg-primary-hover disabled:not-has-data-[slot=spinner]:bg-muted disabled:has-data-[slot=spinner]:bg-primary/80 disabled:has-data-[slot=spinner]:text-primary-foreground [&_svg]:opacity-85",
        outline:
          "border-(--lm-field-line) bg-(--button) text-foreground shadow-button hover:border-(--lm-field-line-hover) hover:bg-(--button-hover) active:bg-muted aria-expanded:border-(--lm-field-line-hover) aria-expanded:bg-muted disabled:border-border disabled:bg-(--lm-field-off) [&_svg]:text-muted-foreground not-disabled:hover:[&_svg]:text-foreground",
        secondary:
          "bg-secondary text-secondary-foreground hover:bg-[color-mix(in_oklch,var(--secondary),var(--foreground)_5%)] active:bg-[color-mix(in_oklch,var(--secondary),var(--foreground)_9%)] [&_svg]:text-muted-foreground",
        ghost:
          "text-foreground hover:bg-muted active:bg-[color-mix(in_oklch,var(--muted),var(--foreground)_5%)] aria-expanded:bg-muted [&_svg]:text-muted-foreground not-disabled:hover:[&_svg]:text-foreground",
        destructive:
          "border-(--lm-field-line) bg-(--button) text-destructive shadow-button hover:border-destructive/45 hover:bg-destructive/5 active:bg-destructive/10 disabled:border-border disabled:bg-(--lm-field-off) [&_svg]:opacity-80",
        // quiet is a row action in a table: no box until pointed at.
        quiet: "text-muted-foreground hover:bg-muted hover:text-foreground active:bg-[color-mix(in_oklch,var(--muted),var(--foreground)_5%)] aria-expanded:bg-muted",
        // quietDanger is a row's delete: muted until pointed at, then red.
        quietDanger: "text-muted-foreground hover:bg-destructive/10 hover:text-destructive active:bg-destructive/15",
        // danger confirms a destructive action, in its dialog only.
        danger:
          "bg-destructive text-[light-dark(#ffffff,#2b0d0a)] shadow-button outline-destructive hover:bg-destructive/90 active:bg-destructive/85 disabled:not-has-data-[slot=spinner]:bg-muted disabled:has-data-[slot=spinner]:bg-destructive/80 disabled:has-data-[slot=spinner]:text-[light-dark(#ffffff,#2b0d0a)] [&_svg]:opacity-85",
        link: "text-link underline-offset-4 hover:underline",
      },
      size: {
        default:
          "h-9 gap-2 px-3.5 has-[>svg:first-child]:pl-3 has-[>svg:last-child:not(:first-child)]:pr-3 in-[[role=search]]:h-10 in-data-[slot=button-group]:rounded-md [:has(>.control)>&]:h-10",
        xs: "h-6 gap-1 rounded-[min(var(--radius-md),8px)] px-2 text-xs has-[>svg:first-child]:pl-1.5 has-[>svg:last-child:not(:first-child)]:pr-1.5 in-data-[slot=button-group]:rounded-md [&_svg:not([class*='size-'])]:size-3",
        sm: "h-8 gap-1.5 px-3 has-[>svg:first-child]:pl-2.5 has-[>svg:last-child:not(:first-child)]:pr-2.5 in-data-[slot=button-group]:rounded-md",
        lg: "h-10 gap-2 px-5 has-[>svg:first-child]:pl-4 has-[>svg:last-child:not(:first-child)]:pr-4",
        icon: "size-9 in-[[role=search]]:size-10 [:has(>.control)>&]:size-10",
        "icon-xs":
          "size-6 rounded-[min(var(--radius-md),8px)] in-data-[slot=button-group]:rounded-md [&_svg:not([class*='size-'])]:size-3",
        "icon-sm":
          "size-8 in-data-[slot=button-group]:rounded-md",
        "icon-lg": "size-10",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

function Button({
  className,
  variant = "default",
  size = "default",
  ...props
}: ButtonPrimitive.Props & VariantProps<typeof buttonVariants>) {
  return (
    <ButtonPrimitive
      data-slot="button"
      data-variant={variant}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
}

export { Button, buttonVariants }
