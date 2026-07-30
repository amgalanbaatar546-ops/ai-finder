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

/**
 * Shared chrome for every transactional email.
 *
 * Styles are inline objects rather than Tailwind classes on purpose: Outlook
 * and several Asian webmail clients strip `<style>` blocks entirely, and inline
 * attributes are the only rendering that is universally honoured. The brand
 * tokens are duplicated here as literals for the same reason — an email cannot
 * read a CSS custom property.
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
  children: ReactNode;
}

export function EmailLayout({ preview, children }: EmailLayoutProps) {
  return (
    <Html lang="en">
      <Head />
      <Preview>{preview}</Preview>
      <Body style={styles.body}>
        <Container style={styles.container}>
          <Text style={styles.brandMark}>{siteConfig.name}</Text>

          {children}

          <Hr style={styles.divider} />

          <Section>
            <Text style={styles.footerText}>
              {siteConfig.name} — global shopping, delivered to Mongolia.
            </Text>
            <Text style={styles.footerText}>
              Questions? Reply to this email or contact{" "}
              <Link href={`mailto:${siteConfig.supportEmail}`} style={{ color: brand.primary }}>
                {siteConfig.supportEmail}
              </Link>
              .
            </Text>
          </Section>
        </Container>
      </Body>
    </Html>
  );
}

export const emailTheme = brand;
