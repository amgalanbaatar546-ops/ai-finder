/**
 * Stand-in for the `server-only` marker package, wired up in `vitest.config.ts`.
 *
 * The real module throws on import outside a React Server Component — which is
 * exactly what a unit test is. Every server module (`env`, and through it
 * `logger`, the repositories and the provider layer) imports it, so without
 * this the entire server half of the codebase would be untestable.
 *
 * Stubbing it here does not weaken the guard: `next build` resolves the real
 * package and still fails a client-side import.
 */
export {};
