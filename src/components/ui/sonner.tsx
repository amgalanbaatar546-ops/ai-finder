"use client";

import { useTheme } from "next-themes";
import { Toaster as Sonner, type ToasterProps } from "sonner";

/**
 * Toast host.
 *
 * Reads the resolved theme so toasts match the page instead of flashing a
 * white panel over a dark UI. Styling is delegated to our CSS variables rather
 * than Sonner's defaults, so a toast is visibly part of this product.
 */
export function Toaster(props: ToasterProps) {
  const { resolvedTheme } = useTheme();

  return (
    <Sonner
      theme={(resolvedTheme as ToasterProps["theme"]) ?? "system"}
      position="bottom-right"
      closeButton
      richColors={false}
      toastOptions={{
        classNames: {
          toast:
            "group rounded-xl border border-border bg-popover text-popover-foreground shadow-floating",
          description: "text-muted-foreground",
          actionButton: "bg-primary text-primary-foreground rounded-lg",
          cancelButton: "bg-secondary text-secondary-foreground rounded-lg",
          error: "border-destructive/30",
          success: "border-success/30",
          warning: "border-warning/30",
        },
      }}
      {...props}
    />
  );
}
