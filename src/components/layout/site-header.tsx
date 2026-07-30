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
import { cn } from "@/lib/utils";

export interface SiteHeaderProps {
  user: UserMenuProps["user"] | null;
}

/**
 * Sticky site header.
 *
 * Transparent over the hero and glass once scrolled — the effect that makes the
 * page feel like a native app rather than a document. The scroll listener is
 * passive so it can never block the scroll thread, and the state is a single
 * boolean so React re-renders once per crossing rather than once per frame.
 */
export function SiteHeader({ user }: SiteHeaderProps) {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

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
        scrolled || mobileOpen ? "border-b glass shadow-subtle" : "border-b border-transparent",
      )}
    >
      <Container size="wide">
        <div className="flex h-16 items-center justify-between gap-6">
          <Logo />

          <nav className="hidden items-center gap-1 md:flex" aria-label="Main">
            {mainNav.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="rounded-lg px-3.5 py-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
              >
                {item.title}
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-2">
            <ThemeToggle />

            {user ? (
              <UserMenu user={user} />
            ) : (
              <div className="hidden items-center gap-2 sm:flex">
                <Button variant="ghost" size="sm" asChild>
                  <Link href={routes.signIn}>Sign in</Link>
                </Button>
                <Button size="sm" asChild>
                  <Link href={routes.signIn}>Get started</Link>
                </Button>
              </div>
            )}

            <Button
              variant="ghost"
              size="icon-sm"
              className="md:hidden"
              aria-label={mobileOpen ? "Close menu" : "Open menu"}
              aria-expanded={mobileOpen}
              onClick={() => setMobileOpen((open) => !open)}
            >
              {mobileOpen ? <X className="size-5" /> : <Menu className="size-5" />}
            </Button>
          </div>
        </div>
      </Container>

      {mobileOpen ? (
        <div className="animate-fade-in border-t glass md:hidden">
          <Container size="wide" className="flex flex-col gap-1 py-5">
            {mainNav.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="rounded-xl px-3 py-3 text-base font-medium transition-colors hover:bg-secondary"
              >
                {item.title}
              </Link>
            ))}

            {!user ? (
              <div className="mt-3 flex flex-col gap-2">
                <Button variant="outline" size="lg" asChild>
                  <Link href={routes.signIn} onClick={() => setMobileOpen(false)}>
                    Sign in
                  </Link>
                </Button>
                <Button size="lg" asChild>
                  <Link href={routes.signIn} onClick={() => setMobileOpen(false)}>
                    Get started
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
