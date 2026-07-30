import type { ComponentProps } from "react";

import { cn } from "@/lib/utils";

/**
 * Loading placeholder.
 *
 * A sweeping shimmer rather than an opacity pulse: the sweep implies "content
 * is arriving", while a pulse reads as "something is broken". Skeletons must
 * match the dimensions of the content they replace, or the page shifts when
 * data lands and Cumulative Layout Shift suffers.
 */
export function Skeleton({ className, ...props }: ComponentProps<"div">) {
  return (
    <div
      data-slot="skeleton"
      aria-hidden
      className={cn(
        "animate-shimmer rounded-lg bg-secondary",
        "bg-[linear-gradient(90deg,transparent_0%,var(--muted-foreground)_50%,transparent_100%)]",
        "bg-[length:200%_100%] opacity-20",
        className,
      )}
      {...props}
    />
  );
}
