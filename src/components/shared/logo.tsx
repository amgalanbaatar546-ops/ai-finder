import Link from "next/link";

import { siteConfig } from "@/config/site";
import { cn } from "@/lib/utils";

/**
 * Wordmark.
 *
 * The glyph is inline SVG rather than an image file: it inherits `currentColor`
 * so it adapts to light and dark automatically, it costs no extra request, and
 * it stays sharp at any density.
 */
export function LogoMark({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "relative flex size-8 items-center justify-center rounded-[10px]",
        "bg-gradient-to-br from-primary to-accent text-white shadow-glow",
        className,
      )}
      aria-hidden
    >
      <svg viewBox="0 0 24 24" fill="none" className="size-[18px]" strokeWidth={2.2}>
        {/* A magnifier over a price tag: search plus commerce, in one mark. */}
        <circle cx="10.5" cy="10.5" r="6" stroke="currentColor" strokeLinecap="round" />
        <path d="M15.2 15.2 20 20" stroke="currentColor" strokeLinecap="round" />
        <path
          d="M8.6 12.2c.5.7 1.3 1.1 2.2 1.1 1.3 0 2.2-.7 2.2-1.7 0-2.3-4.2-1.2-4.2-3.4 0-1 .9-1.7 2-1.7.9 0 1.6.3 2.1 1"
          stroke="currentColor"
          strokeLinecap="round"
        />
      </svg>
    </span>
  );
}

export function Logo({ className, href = "/" }: { className?: string; href?: string }) {
  return (
    <Link
      href={href}
      className={cn(
        "group flex items-center gap-2.5 rounded-lg transition-opacity outline-none hover:opacity-90",
        className,
      )}
      aria-label={`${siteConfig.name} — home`}
    >
      <LogoMark className="transition-transform duration-300 ease-[var(--ease-spring)] group-hover:scale-105" />
      <span className="text-[15px] font-semibold tracking-tight">{siteConfig.name}</span>
    </Link>
  );
}
