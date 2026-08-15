import "server-only";

import type { ReactElement } from "react";
import { Resend } from "resend";

import { mn } from "@/i18n/dictionaries/mn";
import { env, features, isProduction } from "@/lib/env";
import { ExternalServiceError } from "@/lib/errors";
import { logger } from "@/lib/logger";

/**
 * Transactional email transport.
 *
 * Development without a Resend key logs the message instead of sending it, so a
 * new engineer can complete a full sign-in flow — magic link included — with no
 * credentials at all. In production a missing key is a hard failure, because
 * silently dropping an order confirmation is worse than erroring loudly.
 */

const client = features.transactionalEmail ? new Resend(env.RESEND_API_KEY) : null;

export interface SendEmailInput {
  to: string | string[];
  subject: string;
  react: ReactElement;
  replyTo?: string;
  /** Groups messages in the Resend dashboard for deliverability analysis. */
  tags?: Array<{ name: string; value: string }>;
}

export interface SendEmailResult {
  id: string | null;
  delivered: boolean;
}

export async function sendEmail(input: SendEmailInput): Promise<SendEmailResult> {
  if (!client) {
    if (isProduction) {
      throw new ExternalServiceError("resend", mn.errors.emailSendFailed);
    }

    logger.warn("email.skipped_no_provider", {
      to: input.to,
      subject: input.subject,
      hint: "Set RESEND_API_KEY to deliver email for real.",
    });

    return { id: null, delivered: false };
  }

  const { data, error } = await client.emails.send({
    from: env.EMAIL_FROM,
    to: input.to,
    subject: input.subject,
    react: input.react,
    replyTo: input.replyTo,
    tags: input.tags,
  });

  if (error) {
    logger.error("email.send_failed", { error, subject: input.subject });
    throw new ExternalServiceError("resend", mn.errors.emailSendFailed, error);
  }

  logger.info("email.sent", { id: data?.id, subject: input.subject });

  return { id: data?.id ?? null, delivered: true };
}
