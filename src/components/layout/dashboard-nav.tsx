"use client";

import { LayoutDashboard, Package, ScanSearch, TrendingUp, User } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { routes } from "@/constants/routes";
import type { Dictionary } from "@/i18n";
import { cn } from "@/lib/utils";

export interface DashboardNavProps {
  dict: Dictionary["dashboard"]["nav"];
}

/**
 * Navigation for the signed-in area.
 *
 * A client component only because the active item depends on the current path,
 * which a Server Component cannot read. It holds ids and icons; every label
 * comes from the dictionary.
 */
export function DashboardNav({ dict }: DashboardNavProps) {
  const pathname = usePathname();

  const items = [
    { href: routes.dashboard, label: dict.overview, icon: LayoutDashboard, exact: true },
    { href: routes.photoSearch, label: dict.search, icon: ScanSearch, exact: false },
    { href: routes.popular, label: dict.popular, icon: TrendingUp, exact: false },
    { href: routes.orders, label: dict.orders, icon: Package, exact: false },
    { href: routes.profile, label: dict.profile, icon: User, exact: false },
  ];

  return (
    <nav aria-label={dict.overview} className="border-b border-border bg-surface/50">
      {/* Scrolls rather than wraps: five items plus icons do not fit on a
          360px phone, and a wrapped nav pushes the page content below the fold. */}
      <ul className="flex gap-1 overflow-x-auto px-5 sm:px-8">
        {items.map((item) => {
          const isActive = item.exact
            ? pathname === item.href
            : pathname === item.href || pathname.startsWith(`${item.href}/`);

          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={isActive ? "page" : undefined}
                className={cn(
                  "flex items-center gap-2 border-b-2 px-3 py-3 text-sm whitespace-nowrap transition-colors",
                  isActive
                    ? "border-primary font-medium text-foreground"
                    : "border-transparent text-muted-foreground hover:text-foreground",
                )}
              >
                <item.icon className="size-4" aria-hidden />
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
