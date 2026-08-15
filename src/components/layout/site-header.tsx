"use client";

import { Menu, X } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";

import { UserMenu, type UserMenuProps } from "@/components/layout/user-menu";
import { Container } from "@/components/shared/container";
import { Logo } from "@/components/shared/logo";
import { ThemeToggle } from "@/components/shared/theme-toggle";
import { Button } from "@/components/ui/button";
import { mainNav } from "@/config/site";
import { routes } from "@/constants/routes";
import type { Dictionary } from "@/i18n";
import { cn } from "@/lib/utils";

export interface SiteHeaderProps {
  user: UserMenuProps["user"] | null;
  dict: {
    nav: Dictionary["nav"];
    header: Dictionary["header"];
    userMenu: Dictionary["userMenu"];
    signIn: string;
    getStarted: string;
  };
  /**
   * `marketing` — transparent over the hero, section anchors in the centre.
   *
   * `app` — always solid, and no anchors. Those links point at landing-page
   * sections, so inside the signed-in area they navigate away from what the
   * customer is doing while duplicating the dashboard's own navigation
   * immediately below. Solid rather than scroll-dependent because dashboard
   * content begins straight under the bar: left transparent, page content
   * would show through it at rest.
   */
  variant?: "marketing" | "app";
}

/**
 * Sticky site header.
 *
 * Transparent over the hero and glass once scrolled — the effect that makes the
 * page feel like a native app rather than a document. The scroll listener is
 * passive so it can never block the scroll thread, and the state is a single
 * boolean so React re-renders once per crossing rather than once per frame.
 *
 * The element is `fixed`, so it occupies no space in the flow: **every layout
 * that renders it owes its content a 4rem (`h-16`) top offset.** The marketing
 * hero pays it with `pt-32`; the dashboard shell pays it with `pt-16`.
 */
export function SiteHeader({ user, dict, variant = "marketing" }: SiteHeaderProps) {
  const isApp = variant === "app";
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    // The app header never changes with scroll position, so it does not need
    // to listen for it.
    if (isApp) return;

    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [isApp]);

  // A fixed overlay behind an open mobile menu must not scroll the page under it.
  useEffect(() => {
    document.body.style.overflow = mobileOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileOpen]);

  return (
    <header
      className={cn(
        "fixed inset-x-0 top-0 z-50 transition-all duration-300 ease-[var(--ease-out-quint)]",
        isApp || scrolled || mobileOpen
          ? "border-b glass shadow-subtle"
          : "border-b border-transparent",
      )}
    >
      <Container size="wide">
        <div className="flex h-16 items-center justify-between gap-6">
          <Logo />

          {isApp ? null : (
            <nav
              className="hidden items-center gap-1 md:flex"
              aria-label={dict.header.mainNavLabel}
            >
              {mainNav.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className="rounded-lg px-3.5 py-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
                >
                  {dict.nav[item.labelKey]}
                </Link>
              ))}
            </nav>
          )}

          <div className="flex items-center gap-2">
            <ThemeToggle dict={dict.header} />

            {user ? (
              <UserMenu user={user} dict={dict.userMenu} />
            ) : (
              <div className="hidden items-center gap-2 sm:flex">
                <Button variant="ghost" size="sm" asChild>
                  <Link href={routes.signIn}>{dict.signIn}</Link>
                </Button>
                <Button size="sm" asChild>
                  <Link href={routes.signIn}>{dict.getStarted}</Link>
                </Button>
              </div>
            )}

            {/* Nothing to open in app mode: the panel holds only the marketing
                anchors, and the dashboard's own nav is already on screen. */}
            {isApp ? null : (
              <Button
                variant="ghost"
                size="icon-sm"
                className="md:hidden"
                aria-label={mobileOpen ? dict.header.closeMenu : dict.header.openMenu}
                aria-expanded={mobileOpen}
                onClick={() => setMobileOpen((open) => !open)}
              >
                {mobileOpen ? <X className="size-5" /> : <Menu className="size-5" />}
              </Button>
            )}
          </div>
        </div>
      </Container>

      {!isApp && mobileOpen ? (
        <div className="animate-fade-in border-t glass md:hidden">
          <Container size="wide" className="flex flex-col gap-1 py-5">
            {mainNav.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="rounded-xl px-3 py-3 text-base font-medium transition-colors hover:bg-secondary"
              >
                {dict.nav[item.labelKey]}
              </Link>
            ))}

            {!user ? (
              <div className="mt-3 flex flex-col gap-2">
                <Button variant="outline" size="lg" asChild>
                  <Link href={routes.signIn} onClick={() => setMobileOpen(false)}>
                    {dict.signIn}
                  </Link>
                </Button>
                <Button size="lg" asChild>
                  <Link href={routes.signIn} onClick={() => setMobileOpen(false)}>
                    {dict.getStarted}
                  </Link>
                </Button>
              </div>
            ) : null}
          </Container>
        </div>
      ) : null}
    </header>
  );
}
