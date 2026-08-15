import {
  Body,
  Container,
  Head,
  Hr,
  Html,
  Link,
  Preview,
  Section,
  Text,
} from "@react-email/components";
import type { ReactNode } from "react";

import { siteConfig } from "@/config/site";
import { getDictionary } from "@/i18n";
import { DEFAULT_LOCALE, LOCALE_TAGS, type AppLocale } from "@/i18n/config";

/**
 * Shared chrome for every transactional email.
 *
 * Styles are inline objects rather than Tailwind classes on purpose: Outlook
 * and several Asian webmail clients strip `<style>` blocks entirely, and inline
 * attributes are the only rendering universally honoured. The brand tokens are
 * duplicated here as literals for the same reason — an email cannot read a CSS
 * custom property.
 *
 * The font stack deliberately leads with system faces: Geist is not installed
 * on a recipient's machine and webfonts are blocked by most mail clients, so
 * the practical choice is between a system font that renders Cyrillic
 * correctly and a fallback chosen at random by the client.
 */

const brand = {
  primary: "#2563EB",
  text: "#0F172A",
  muted: "#64748B",
  border: "#E2E8F0",
  background: "#F8FAFC",
  surface: "#FFFFFF",
} as const;

const styles = {
  body: {
    backgroundColor: brand.background,
    fontFamily:
      "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif",
    margin: 0,
    padding: "40px 0",
  },
  container: {
    backgroundColor: brand.surface,
    border: `1px solid ${brand.border}`,
    borderRadius: "16px",
    margin: "0 auto",
    maxWidth: "560px",
    padding: "40px",
  },
  brandMark: {
    color: brand.primary,
    fontSize: "18px",
    fontWeight: 700,
    letterSpacing: "-0.02em",
    margin: "0 0 32px",
  },
  footerText: {
    color: brand.muted,
    fontSize: "12px",
    lineHeight: "20px",
    margin: "4px 0",
  },
  divider: {
    borderColor: brand.border,
    margin: "32px 0 24px",
  },
} as const;

export interface EmailLayoutProps {
  /** Inbox preview line. Without it, clients show the first body text instead. */
  preview: string;
  locale?: AppLocale;
  children: ReactNode;
}

export function EmailLayout({ preview, locale = DEFAULT_LOCALE, children }: EmailLayoutProps) {
  const dict = getDictionary(locale);

  return (
    <Html lang={LOCALE_TAGS[locale]}>
      <Head />
      <Preview>{preview}</Preview>
      <Body style={styles.body}>
        <Container style={styles.container}>
          <Text style={styles.brandMark}>{siteConfig.name}</Text>

          {children}

          <Hr style={styles.divider} />

          <Section>
            <Text style={styles.footerText}>
              {siteConfig.name} — {dict.email.layout.footerTagline}
            </Text>
            <Text style={styles.footerText}>
              {dict.email.layout.supportPrefix}{" "}
              <Link href={`mailto:${siteConfig.supportEmail}`} style={{ color: brand.primary }}>
                {siteConfig.supportEmail}
              </Link>{" "}
              {dict.email.layout.supportSuffix}
            </Text>
          </Section>
        </Container>
      </Body>
    </Html>
  );
}

export const emailTheme = brand;
