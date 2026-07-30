import type { ComponentProps, ElementType } from "react";

import { cn } from "@/lib/utils";

/**
 * Horizontal layout primitive.
 *
 * One definition of "how wide is the content column and how far from the edge
 * on mobile", so sections cannot drift a few pixels out of alignment with each
 * other — the kind of inconsistency that makes a page feel amateur without
 * anyone being able to say why.
 */
export function Container({
  className,
  as: Component = "div",
  size = "default",
  ...props
}: ComponentProps<"div"> & { as?: ElementType; size?: "default" | "narrow" | "wide" }) {
  return (
    <Component
      className={cn(
        "mx-auto w-full px-5 sm:px-8",
        size === "narrow" && "max-w-3xl",
        size === "default" && "max-w-6xl",
        size === "wide" && "max-w-7xl",
        className,
      )}
      {...props}
    />
  );
}

/**
 * Vertical rhythm. Generous spacing is the single biggest contributor to a
 * page reading as premium, so the scale starts high and grows on desktop.
 */
export function Section({
  className,
  as: Component = "section",
  ...props
}: ComponentProps<"section"> & { as?: ElementType }) {
  return <Component className={cn("py-20 sm:py-28 lg:py-32", className)} {...props} />;
}
