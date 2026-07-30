"use client";

import { motion, useReducedMotion, type Variants } from "framer-motion";
import type { ReactNode } from "react";

import { DURATION, EASE_OUT_QUINT } from "@/constants/motion";

/**
 * Scroll-reveal wrapper.
 *
 * One definition of the product's entrance motion, so every section animates
 * identically instead of each author picking their own duration and easing.
 *
 * Three things make this production-safe rather than decorative:
 *   • `once: true` — content animates on first view only. Re-animating on every
 *     scroll-by is the fastest way to make a page feel cheap.
 *   • `margin: "-80px"` — fires slightly before the element reaches the
 *     viewport, so the motion has finished by the time the eye arrives.
 *   • `useReducedMotion` — collapses to an instant, opacity-only change when
 *     the OS asks for reduced motion. Content must never be gated behind an
 *     animation that will not run.
 */
export interface RevealProps {
  children: ReactNode;
  /** Stagger offset in seconds, for a sequence of siblings. */
  delay?: number;
  className?: string;
}

export function Reveal({ children, delay = 0, className }: RevealProps) {
  const reduceMotion = useReducedMotion();

  const variants: Variants = {
    hidden: { opacity: 0, y: reduceMotion ? 0 : 24 },
    visible: {
      opacity: 1,
      y: 0,
      transition: {
        duration: reduceMotion ? 0.01 : DURATION.slow,
        delay: reduceMotion ? 0 : delay,
        ease: EASE_OUT_QUINT,
      },
    },
  };

  return (
    <motion.div
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, margin: "-80px" }}
      variants={variants}
      className={className}
    >
      {children}
    </motion.div>
  );
}
