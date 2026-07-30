import { Slot } from "@radix-ui/react-slot";
import { cva, type VariantProps } from "class-variance-authority";
import { Loader2 } from "lucide-react";
import type { ComponentProps } from "react";

import { cn } from "@/lib/utils";

/**
 * Button.
 *
 * Micro-interaction: a 1px lift on hover and a scale-down on press. Both are
 * transforms, so they run on the compositor and never trigger layout — the
 * difference between a button that feels instant and one that feels cheap.
 *
 * `asChild` merges these styles onto a child element, which is how a `<Link>`
 * can look like a button without nesting an anchor inside a button (invalid
 * HTML that breaks keyboard navigation and screen readers).
 */
const buttonVariants = cva(
  cn(
    "inline-flex shrink-0 items-center justify-center gap-2 rounded-xl whitespace-nowrap",
    "text-sm font-medium transition-all duration-200 outline-none",
    "focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:ring-offset-2 focus-visible:ring-offset-background",
    "disabled:pointer-events-none disabled:opacity-50",
    "[&_svg]:pointer-events-none [&_svg:not([class*='size-'])]:size-4",
    "active:scale-[0.98]",
  ),
  {
    variants: {
      variant: {
        default:
          "bg-primary text-primary-foreground shadow-soft hover:-translate-y-px hover:bg-primary/90 hover:shadow-lifted",
        accent:
          "bg-accent text-accent-foreground shadow-soft hover:-translate-y-px hover:bg-accent/90 hover:shadow-lifted",
        secondary: "bg-secondary text-secondary-foreground hover:bg-secondary/80",
        outline:
          "border border-border bg-surface text-foreground shadow-subtle hover:border-primary/30 hover:bg-surface-muted",
        ghost: "text-foreground hover:bg-secondary hover:text-secondary-foreground",
        link: "text-primary underline-offset-4 hover:underline",
        destructive:
          "bg-destructive text-destructive-foreground shadow-soft hover:bg-destructive/90 hover:shadow-lifted",
        glass: "border glass text-foreground shadow-soft hover:shadow-lifted",
      },
      size: {
        sm: "h-9 rounded-lg px-3.5 text-[13px]",
        default: "h-10 px-5",
        lg: "h-12 rounded-2xl px-7 text-base",
        xl: "h-14 rounded-2xl px-9 text-base font-semibold",
        icon: "size-10",
        "icon-sm": "size-9 rounded-lg",
      },
    },
    defaultVariants: { variant: "default", size: "default" },
  },
);

export interface ButtonProps extends ComponentProps<"button">, VariantProps<typeof buttonVariants> {
  asChild?: boolean;
  /** Swaps the leading content for a spinner and disables interaction. */
  loading?: boolean;
}

export function Button({
  className,
  variant,
  size,
  asChild = false,
  loading = false,
  disabled,
  children,
  ...props
}: ButtonProps) {
  const Component = asChild ? Slot : "button";

  return (
    <Component
      data-slot="button"
      className={cn(buttonVariants({ variant, size, className }))}
      disabled={disabled ?? loading}
      // Announces the pending state to assistive technology, which cannot see
      // the spinner.
      aria-busy={loading || undefined}
      {...props}
    >
      {loading ? (
        <>
          <Loader2 className="size-4 animate-spin" aria-hidden />
          {children}
        </>
      ) : (
        children
      )}
    </Component>
  );
}

export { buttonVariants };
