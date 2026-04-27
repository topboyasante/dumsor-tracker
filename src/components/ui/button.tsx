import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { Slot } from "radix-ui"

import { cn } from "@/lib/utils"

const buttonVariants = cva(
  "group/button inline-flex shrink-0 items-center justify-center rounded-4xl text-sm font-medium whitespace-nowrap outline-none select-none focus-visible:ring-3 focus-visible:ring-ring/30 disabled:pointer-events-none disabled:opacity-50 aria-invalid:ring-3 aria-invalid:ring-destructive/20 dark:aria-invalid:ring-destructive/40 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default:
          "bg-linear-to-t from-brand to-brand/85 text-brand-foreground border border-b-2 border-zinc-950/40 shadow-md shadow-zinc-950/20 ring-1 ring-inset ring-white/25 transition-[filter] duration-200 hover:brightness-110 active:brightness-90 dark:inset-shadow-2xs dark:inset-shadow-white/10 dark:border-x-0 dark:border-t-0 dark:border-zinc-950/50 dark:ring-white/5",
        outline:
          "bg-linear-to-t from-background to-muted/40 text-foreground border border-b-2 border-border shadow-md shadow-zinc-950/10 ring-1 ring-inset ring-white/60 transition-[filter] duration-200 hover:brightness-95 active:brightness-90 aria-expanded:brightness-95 dark:from-input/20 dark:to-input/40 dark:inset-shadow-2xs dark:inset-shadow-white/5 dark:border-x-0 dark:border-t-0 dark:border-zinc-950/50 dark:ring-white/5",
        secondary:
          "bg-linear-to-t from-secondary to-secondary/80 text-secondary-foreground border border-b-2 border-zinc-950/20 shadow-md shadow-zinc-950/10 ring-1 ring-inset ring-white/50 transition-[filter] duration-200 hover:brightness-95 active:brightness-90 aria-expanded:brightness-95 dark:inset-shadow-2xs dark:inset-shadow-white/10 dark:border-x-0 dark:border-t-0 dark:border-zinc-950/50 dark:ring-white/5",
        destructive:
          "bg-linear-to-t from-destructive to-destructive/85 text-white border border-b-2 border-zinc-950/40 shadow-md shadow-zinc-950/20 ring-1 ring-inset ring-white/25 transition-[filter] duration-200 hover:brightness-110 active:brightness-90 focus-visible:ring-destructive/30 dark:inset-shadow-2xs dark:inset-shadow-white/10 dark:border-x-0 dark:border-t-0 dark:border-zinc-950/50 dark:ring-white/5",
        ghost:
          "border border-transparent transition-colors hover:bg-muted hover:text-foreground aria-expanded:bg-muted aria-expanded:text-foreground dark:hover:bg-muted/50",
        link: "text-primary underline-offset-4 transition-colors hover:underline",
      },
      size: {
        default:
          "h-9 gap-1.5 px-3 has-data-[icon=inline-end]:pr-2.5 has-data-[icon=inline-start]:pl-2.5",
        xs: "h-6 gap-1 px-2.5 text-xs has-data-[icon=inline-end]:pr-2 has-data-[icon=inline-start]:pl-2 [&_svg:not([class*='size-'])]:size-3",
        sm: "h-8 gap-1 px-3 has-data-[icon=inline-end]:pr-2 has-data-[icon=inline-start]:pl-2",
        lg: "h-10 gap-1.5 px-4 has-data-[icon=inline-end]:pr-3 has-data-[icon=inline-start]:pl-3",
        icon: "size-9",
        "icon-xs": "size-6 [&_svg:not([class*='size-'])]:size-3",
        "icon-sm": "size-8",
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
  asChild = false,
  ...props
}: React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean
  }) {
  const Comp = asChild ? Slot.Root : "button"

  return (
    <Comp
      data-slot="button"
      data-variant={variant}
      data-size={size}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
}

export { Button, buttonVariants }
