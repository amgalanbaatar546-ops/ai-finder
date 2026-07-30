import "server-only";

import { headers } from "next/headers";
import type { z } from "zod";

import { assertPermission, assertUser, type SessionUser } from "@/lib/auth/guards";
import type { PermissionValue } from "@/lib/auth/permissions";
import { hashIp, newRequestId } from "@/lib/crypto";
import {
  RateLimitError,
  ValidationError,
  toAppError,
  toPublicMessage,
  type FieldErrors,
} from "@/lib/errors";
import { logger, type Logger } from "@/lib/logger";
import { rateLimiter, type RateLimitOptions } from "@/lib/rate-limit";
import { actionFailure, actionSuccess, type ActionResult } from "@/types/action";

/**
 * Server Action factory.
 *
 * Every action needs the same five things: input validation, an authentication
 * check, a rate limit, structured logging, and error mapping that does not leak
 * internals to the browser. Written by hand at each call site, one of them
 * eventually gets forgotten — and the one that gets forgotten is usually the
 * authorisation check.
 *
 * `defineAction` makes the safe path the shortest path. An action declares what
 * it needs; the wrapper guarantees the rest ran, in the right order, before the
 * handler body executes.
 *
 *   export const submitOrder = defineAction({
 *     name: "order.submit",
 *     input: submitOrderSchema,
 *     auth: "user",
 *     rateLimit: RateLimitPolicy.ORDER_SUBMIT,
 *     handler: async ({ input, ctx }) => orderService.submit(input, ctx.user),
 *   });
 */

export interface ActionContext<TUser extends SessionUser | null = SessionUser | null> {
  user: TUser;
  requestId: string;
  ipHash: string | null;
  logger: Logger;
}

type AuthRequirement = "public" | "user" | PermissionValue;

interface DefineActionConfig<
  TSchema extends z.ZodType | undefined,
  TResult,
  TAuth extends AuthRequirement,
> {
  /** Stable identifier used in logs and rate-limit keys, e.g. `order.submit`. */
  name: string;
  input?: TSchema;
  auth: TAuth;
  rateLimit?: RateLimitOptions;
  handler: (args: {
    input: TSchema extends z.ZodType ? z.infer<TSchema> : undefined;
    ctx: ActionContext<TAuth extends "public" ? SessionUser | null : SessionUser>;
  }) => Promise<TResult>;
}

/**
 * `redirect()` and `notFound()` signal control flow by throwing. Catching them
 * would turn a successful redirect into a spurious "something went wrong",
 * which is one of the most confusing bugs in the App Router — so they are
 * re-thrown untouched before any error mapping happens.
 */
function isControlFlowError(error: unknown): boolean {
  const digest = (error as { digest?: unknown } | null)?.digest;
  return (
    typeof digest === "string" &&
    (digest.startsWith("NEXT_REDIRECT") || digest === "NEXT_NOT_FOUND")
  );
}

/** Zod issues → the shape React Hook Form's `setError` expects. */
function toFieldErrors(error: z.ZodError): FieldErrors {
  const fieldErrors: FieldErrors = {};

  for (const issue of error.issues) {
    const key = issue.path.join(".") || "_form";
    (fieldErrors[key] ??= []).push(issue.message);
  }

  return fieldErrors;
}

async function currentIpHash(): Promise<string | null> {
  const headerList = await headers();
  const forwardedFor = headerList.get("x-forwarded-for");
  const ip = forwardedFor?.split(",")[0]?.trim() ?? headerList.get("x-real-ip");
  return hashIp(ip);
}

async function currentRequestId(): Promise<string> {
  const headerList = await headers();
  return headerList.get("x-request-id") ?? newRequestId();
}

export function defineAction<
  TResult,
  TAuth extends AuthRequirement,
  TSchema extends z.ZodType | undefined = undefined,
>(config: DefineActionConfig<TSchema, TResult, TAuth>) {
  return async function action(
    rawInput: TSchema extends z.ZodType ? z.input<TSchema> : void,
  ): Promise<ActionResult<TResult>> {
    const requestId = await currentRequestId();
    const actionLogger = logger.child({ action: config.name, requestId });
    const startedAt = Date.now();

    try {
      // 1. Authentication and authorisation, before anything else touches input.
      const user =
        config.auth === "public"
          ? await (async () => {
              const { getCurrentUser } = await import("@/lib/auth/guards");
              return getCurrentUser();
            })()
          : config.auth === "user"
            ? await assertUser()
            : await assertPermission(config.auth as PermissionValue);

      const ipHash = await currentIpHash();

      // 2. Rate limit. Keyed by user when known, by hashed IP otherwise, so an
      //    anonymous flood cannot exhaust an authenticated customer's budget.
      if (config.rateLimit) {
        const subject = user?.id ?? ipHash ?? "anonymous";
        const result = await rateLimiter.check(`${config.name}:${subject}`, config.rateLimit);

        if (!result.success) {
          actionLogger.warn("action.rate_limited", { subject, limit: result.limit });
          throw new RateLimitError(result.retryAfterSeconds);
        }
      }

      // 3. Validation. Never trust the client — a Server Action is a public
      //    HTTP endpoint that happens to have a nice calling convention.
      let input: unknown;

      if (config.input) {
        const parsed = config.input.safeParse(rawInput);
        if (!parsed.success) {
          throw new ValidationError(
            "Please check the highlighted fields.",
            toFieldErrors(parsed.error),
          );
        }
        input = parsed.data;
      }

      const data = await config.handler({
        input: input as TSchema extends z.ZodType ? z.infer<TSchema> : undefined,
        ctx: {
          user,
          requestId,
          ipHash,
          logger: actionLogger,
        } as ActionContext<TAuth extends "public" ? SessionUser | null : SessionUser>,
      });

      actionLogger.info("action.succeeded", { durationMs: Date.now() - startedAt });

      return actionSuccess(data);
    } catch (error) {
      if (isControlFlowError(error)) throw error;

      const appError = toAppError(error);

      // Operational failures are business outcomes and log at warn; anything
      // else is a defect and carries its stack trace.
      if (appError.isOperational) {
        actionLogger.warn("action.failed", {
          code: appError.code,
          message: appError.message,
          durationMs: Date.now() - startedAt,
        });
      } else {
        actionLogger.error("action.errored", {
          error: appError.cause ?? appError,
          durationMs: Date.now() - startedAt,
        });
      }

      return actionFailure(appError.code, toPublicMessage(appError), appError.fieldErrors);
    }
  };
}
