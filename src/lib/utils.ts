import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

/**
 * Merges class names with Tailwind conflict resolution, so a component's
 * default (`px-4`) genuinely loses to a caller's override (`px-8`) instead of
 * both landing in the class list and the winner being decided by stylesheet
 * order. Every component in `src/components` accepts `className` and pipes it
 * through here.
 */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
