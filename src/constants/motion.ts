/**
 * Motion tokens.
 *
 * Mirrors the easings defined in `globals.css` so a CSS transition and a
 * Framer Motion animation on the same element move identically. The tuple type
 * is explicit because Framer's `ease` expects a fixed-length cubic-bézier
 * definition, not a general number array.
 */
export const EASE_OUT_QUINT: [number, number, number, number] = [0.22, 1, 0.36, 1];
export const EASE_SPRING: [number, number, number, number] = [0.34, 1.56, 0.64, 1];

export const DURATION = {
  fast: 0.2,
  base: 0.35,
  slow: 0.6,
} as const;

/** Seconds between siblings in a staggered entrance. */
export const STAGGER = 0.08;
