import { Button, Link, Section, Text } from "@react-email/components";

import { EmailLayout, emailTheme } from "@/emails/components/email-layout";

export interface MagicLinkEmailProps {
  url: string;
  /** Shown so the recipient can confirm the link was meant for this address. */
  email: string;
  expiresInMinutes: number;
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

export function MagicLinkEmail({ url, email, expiresInMinutes }: MagicLinkEmailProps) {
  return (
    <EmailLayout preview="Your sign-in link is ready">
      <Text style={styles.heading}>Sign in to your account</Text>

      <Text style={styles.paragraph}>
        Click the button below to sign in as <strong>{email}</strong>. This link expires in{" "}
        {expiresInMinutes} minutes and can only be used once.
      </Text>

      <Section>
        <Button href={url} style={styles.button}>
          Sign in
        </Button>
      </Section>

      <Text style={styles.fallback}>
        If the button does not work, paste this address into your browser:
        <br />
        <Link href={url} style={{ color: emailTheme.primary }}>
          {url}
        </Link>
      </Text>

      <Text style={styles.fallback}>
        Didn&apos;t request this? You can safely ignore this email — nobody can access your account
        without the link above.
      </Text>
    </EmailLayout>
  );
}

export default MagicLinkEmail;
