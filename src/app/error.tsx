"use client";

import { RefreshCw } from "lucide-react";
import Link from "next/link";
import { useEffect } from "react";

import { Button } from "@/components/ui/button";
import { routes } from "@/constants/routes";

/**
 * Root error boundary.
 *
 * `error.digest` is the only detail shown to the user. In production Next.js
 * replaces the real message with an opaque digest before it ever reaches the
 * browser — deliberately, since a stack trace or a database error can disclose
 * schema and file paths. The digest is what correlates the user's report with
 * the full server-side log entry.
 */
export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Server errors are already logged server-side; this captures the client
    // half. Phase 5 forwards it to the error tracker.
    console.error("Unhandled application error", error);
  }, [error]);

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-8 px-5 text-center">
      <div className="flex flex-col items-center gap-3">
        <h1 className="text-2xl font-semibold tracking-[-0.02em]">Something went wrong</h1>
        <p className="max-w-md leading-relaxed text-pretty text-muted-foreground">
          An unexpected error interrupted this page. It has been logged, and trying again often
          resolves it.
        </p>
        {error.digest ? (
          <p className="rounded-lg bg-secondary px-3 py-1.5 font-mono text-xs text-muted-foreground">
            Reference: {error.digest}
          </p>
        ) : null}
      </div>

      <div className="flex flex-col gap-3 sm:flex-row">
        <Button onClick={reset}>
          <RefreshCw className="size-4" />
          Try again
        </Button>
        <Button variant="ghost" asChild>
          <Link href={routes.home}>Back to home</Link>
        </Button>
      </div>
    </div>
  );
}
