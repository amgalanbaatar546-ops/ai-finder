import Link from "next/link";

import { Logo } from "@/components/shared/logo";
import { Button } from "@/components/ui/button";
import { routes } from "@/constants/routes";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-8 px-5 text-center">
      <Logo />

      <div className="flex flex-col items-center gap-3">
        <p
          data-numeric
          className="text-7xl font-semibold tracking-[-0.04em] text-muted-foreground/20"
        >
          404
        </p>
        <h1 className="text-2xl font-semibold tracking-[-0.02em]">This page doesn&apos;t exist</h1>
        <p className="max-w-md leading-relaxed text-pretty text-muted-foreground">
          The link may be broken, or the page may have moved. Let&apos;s get you back to finding
          better prices.
        </p>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row">
        <Button asChild>
          <Link href={routes.home}>Back to home</Link>
        </Button>
        <Button variant="ghost" asChild>
          <Link href={routes.dashboard}>Go to dashboard</Link>
        </Button>
      </div>
    </div>
  );
}
