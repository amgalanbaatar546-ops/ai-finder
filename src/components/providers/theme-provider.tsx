"use client";

import { ThemeProvider as NextThemesProvider } from "next-themes";
import type { ComponentProps } from "react";

/**
 * Theme provider.
 *
 * `next-themes` injects a blocking inline script that sets the `.dark` class
 * before first paint, which is what prevents the white flash a dark-mode user
 * would otherwise see on every navigation. `disableTransitionOnChange` stops
 * every transitioned property on the page from animating at once when the theme
 * is toggled — without it the switch looks like a slow, staggered wipe.
 */
export function ThemeProvider({ children, ...props }: ComponentProps<typeof NextThemesProvider>) {
  return (
    <NextThemesProvider
      attribute="class"
      defaultTheme="system"
      enableSystem
      disableTransitionOnChange
      {...props}
    >
      {children}
    </NextThemesProvider>
  );
}
