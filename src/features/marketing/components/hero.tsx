"use client";

import { motion, useReducedMotion, type Variants } from "framer-motion";
import { ArrowRight, ImageIcon, Sparkles, Upload } from "lucide-react";
import Link from "next/link";

import { Container } from "@/components/shared/container";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { MARKETPLACES } from "@/constants/marketplaces";
import { DURATION, EASE_OUT_QUINT, STAGGER } from "@/constants/motion";
import { routes } from "@/constants/routes";
import { HeroPricePreview } from "@/features/marketing/components/hero-price-preview";
import type { Dictionary } from "@/i18n";

/**
 * Landing hero.
 *
 * The upload surface is deliberately the largest element on the page: it is the
 * product's only entry point, and every pixel spent elsewhere competes with it.
 *
 * Phase 1 note — this dropzone is presentational. It routes to sign-in rather
 * than pretending to accept a file, because a dropzone that silently does
 * nothing is worse than an honest call to action. Phase 2 replaces the anchor
 * with the real uploader; the markup and motion stay exactly as they are.
 */

const container: Variants = {
  hidden: {},
  visible: { transition: { staggerChildren: STAGGER, delayChildren: 0.1 } },
};

export interface HeroProps {
  dict: Dictionary["hero"];
  preview: Dictionary["preview"];
  marketplaceLocalLabel: string;
}

export function Hero({ dict, preview, marketplaceLocalLabel }: HeroProps) {
  const reduceMotion = useReducedMotion();

  const item: Variants = {
    hidden: { opacity: 0, y: reduceMotion ? 0 : 20 },
    visible: {
      opacity: 1,
      y: 0,
      transition: { duration: reduceMotion ? 0.01 : DURATION.slow, ease: EASE_OUT_QUINT },
    },
  };

  return (
    <section className="relative overflow-hidden pt-32 pb-20 sm:pt-40 sm:pb-28">
      {/* Ambient background. `pointer-events-none` and `aria-hidden` because it
          is pure decoration that must never intercept a click or be announced. */}
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10 overflow-hidden">
        <div className="absolute inset-0 bg-grid [mask-image:radial-gradient(ellipse_60%_50%_at_50%_0%,black,transparent)] opacity-[0.35]" />
        <div className="absolute -top-40 left-1/2 size-[42rem] -translate-x-1/2 rounded-full bg-primary/20 blur-[128px]" />
        <div className="absolute top-32 -right-32 size-[28rem] rounded-full bg-accent/15 blur-[128px]" />
      </div>

      <Container>
        <motion.div
          variants={container}
          initial="hidden"
          animate="visible"
          className="flex flex-col items-center text-center"
        >
          <motion.div variants={item}>
            <Badge variant="soft" className="gap-1.5 px-3.5 py-1.5 text-xs">
              <Sparkles className="size-3.5" />
              {dict.badge}
            </Badge>
          </motion.div>

          <motion.h1
            variants={item}
            className="mt-7 max-w-4xl text-4xl leading-[1.05] font-semibold tracking-[-0.04em] text-balance sm:text-6xl lg:text-7xl"
          >
            {dict.headlineLead}
            <br />
            <span className="text-gradient">{dict.headlineAccent}</span>
          </motion.h1>

          <motion.p
            variants={item}
            className="mt-6 max-w-2xl text-lg leading-relaxed text-pretty text-muted-foreground sm:text-xl"
          >
            {dict.subheadline}
          </motion.p>

          {/* ---- Upload surface ---- */}
          <motion.div variants={item} className="mt-12 w-full max-w-2xl">
            <Link
              href={routes.signIn}
              className="group block rounded-3xl outline-none"
              aria-label={dict.uploadAriaLabel}
            >
              <div
                className={[
                  "relative flex flex-col items-center gap-5 rounded-3xl border-2 border-dashed border-border",
                  "bg-surface/60 px-8 py-14 backdrop-blur-sm transition-all duration-300 ease-[var(--ease-out-quint)]",
                  "group-hover:-translate-y-0.5 group-hover:border-primary/40 group-hover:bg-surface group-hover:shadow-lifted",
                  "group-focus-visible:border-primary group-focus-visible:shadow-glow",
                ].join(" ")}
              >
                <span className="relative flex size-16 items-center justify-center rounded-2xl bg-primary-soft text-primary">
                  {/* Expanding ring — a quiet, repeating invitation to act. */}
                  <span
                    aria-hidden
                    className="absolute inset-0 animate-pulse-ring rounded-2xl bg-primary/20"
                  />
                  <Upload className="relative size-7" />
                </span>

                <div className="flex flex-col items-center gap-1.5">
                  <p className="text-lg font-medium">{dict.uploadTitle}</p>
                  <p className="text-sm text-muted-foreground">{dict.uploadHint}</p>
                </div>

                <div className="flex flex-wrap items-center justify-center gap-2 text-xs text-muted-foreground">
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-2.5 py-1">
                    <ImageIcon className="size-3" />
                    {dict.uploadPaste}
                  </span>
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-surface px-2.5 py-1">
                    {dict.uploadCamera}
                  </span>
                </div>
              </div>
            </Link>
          </motion.div>

          <motion.div variants={item} className="mt-8 flex flex-col items-center gap-4 sm:flex-row">
            <Button size="xl" asChild>
              <Link href={routes.signIn}>
                {dict.primaryCta}
                <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" />
              </Link>
            </Button>
            <Button size="xl" variant="ghost" asChild>
              <Link href="#how-it-works">{dict.secondaryCta}</Link>
            </Button>
          </motion.div>

          <motion.p variants={item} className="mt-6 text-sm text-muted-foreground">
            {dict.reassurance}
          </motion.p>

          {/* ---- Marketplace trust strip ---- */}
          <motion.div variants={item} className="mt-14 w-full">
            <p className="text-xs font-medium tracking-[0.14em] text-muted-foreground uppercase">
              {dict.marketplacesLabel}
            </p>
            <div className="mt-5 flex overflow-hidden mask-fade-x">
              <div className="flex shrink-0 animate-marquee items-center gap-3 pr-3">
                {[...MARKETPLACES, ...MARKETPLACES].map((marketplace, index) => (
                  <span
                    key={`${marketplace.slug}-${index}`}
                    className="flex shrink-0 items-center gap-2 rounded-full border border-border bg-surface/80 px-4 py-2 text-sm font-medium text-muted-foreground"
                  >
                    <span aria-hidden>{marketplace.flag}</span>
                    {marketplace.slug === "MONGOLIAN_LOCAL"
                      ? marketplaceLocalLabel
                      : marketplace.name}
                  </span>
                ))}
              </div>
            </div>
          </motion.div>
        </motion.div>

        <HeroPricePreview dict={preview} />
      </Container>
    </section>
  );
}
