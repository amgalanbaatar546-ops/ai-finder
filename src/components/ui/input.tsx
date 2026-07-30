import type { ComponentProps } from "react";

import { cn } from "@/lib/utils";

export function Input({ className, type, ...props }: ComponentProps<"input">) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        "flex h-11 w-full min-w-0 rounded-xl border border-input bg-surface px-4 py-2 text-sm",
        "shadow-subtle transition-[color,box-shadow,border-color] outline-none",
        "placeholder:text-muted-foreground",
        // 16px on mobile: anything smaller makes iOS Safari zoom the viewport
        // on focus, which feels like a bug to the user.
        "text-base md:text-sm",
        "file:inline-flex file:border-0 file:bg-transparent file:text-sm file:font-medium",
        "focus-visible:border-primary/40 focus-visible:ring-[3px] focus-visible:ring-ring/20",
        "disabled:cursor-not-allowed disabled:opacity-50",
        "aria-invalid:border-destructive aria-invalid:ring-[3px] aria-invalid:ring-destructive/20",
        className,
      )}
      {...props}
    />
  );
}
