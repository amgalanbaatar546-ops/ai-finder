import { Button, Link, Section, Text } from "@react-email/components";

import { EmailLayout, emailTheme } from "@/emails/components/email-layout";
import { getDictionary, interpolate } from "@/i18n";
import { DEFAULT_LOCALE, type AppLocale } from "@/i18n/config";

export interface MagicLinkEmailProps {
  url: string;
  /** Shown so the recipient can confirm the link was meant for this address. */
  email: string;
  expiresInMinutes: number;
  /** Recipient's language. Defaults to Mongolian for a first-time sign-in. */
  locale?: AppLocale;
}

const styles = {
  heading: {
    color: emailTheme.text,
    fontSize: "24px",
    fontWeight: 600,
    letterSpacing: "-0.02em",
    lineHeight: "32px",
    margin: "0 0 12px",
  },
  paragraph: {
    color: emailTheme.muted,
    fontSize: "15px",
    lineHeight: "24px",
    margin: "0 0 24px",
  },
  button: {
    backgroundColor: emailTheme.primary,
    borderRadius: "10px",
    color: "#FFFFFF",
    display: "inline-block",
    fontSize: "15px",
    fontWeight: 600,
    padding: "14px 28px",
    textDecoration: "none",
  },
  fallback: {
    color: emailTheme.muted,
    fontSize: "13px",
    lineHeight: "20px",
    margin: "24px 0 0",
    wordBreak: "break-all" as const,
  },
} as const;

export function MagicLinkEmail({
  url,
  email,
  expiresInMinutes,
  locale = DEFAULT_LOCALE,
}: MagicLinkEmailProps) {
  const dict = getDictionary(locale);
  const copy = dict.email.magicLink;

  return (
    <EmailLayout preview={copy.preview} locale={locale}>
      <Text style={styles.heading}>{copy.heading}</Text>

      <Text style={styles.paragraph}>
        {interpolate(copy.body, { email, minutes: expiresInMinutes })}
      </Text>

      <Section>
        <Button href={url} style={styles.button}>
          {copy.button}
        </Button>
      </Section>

      <Text style={styles.fallback}>
        {copy.fallback}
        <br />
        <Link href={url} style={{ color: emailTheme.primary }}>
          {url}
        </Link>
      </Text>

      <Text style={styles.fallback}>{copy.ignore}</Text>
    </EmailLayout>
  );
}

export default MagicLinkEmail;
