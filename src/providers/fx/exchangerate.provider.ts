import { z } from "zod";

import { mn } from "@/i18n/dictionaries/mn";
import { ExternalServiceError } from "@/lib/errors";
import { logger } from "@/lib/logger";

import type { FxProvider, FxRateSet } from "./types";

/**
 * exchangerate-api.com.
 *
 * Chosen because it has a genuinely keyless endpoint. Every quote this product
 * makes depends on an MNT rate, so the failure mode of "nobody has configured
 * the FX key yet" cannot be an empty price list — a new deployment has to be
 * able to show a real tögrög figure before anyone signs up for anything. With
 * `EXCHANGE_RATE_API_KEY` set it switches to the authenticated endpoint, which
 * refreshes hourly rather than daily; the response shapes differ only in the
 * name of the rates object, which is handled below.
 *
 * MNT is the reason this matters more than it looks: the tögrög is thinly
 * traded and sources disagree by more than they do on major pairs. `source` is
 * written onto every `ExchangeRate` row precisely so a disputed quote can be
 * traced back to the feed that produced it.
 */

const KEYLESS_BASE_URL = "https://open.er-api.com/v6/latest";
const KEYED_BASE_URL = "https://v6.exchangerate-api.com/v6";

const DEFAULT_TIMEOUT_MS = 10_000;
const DEFAULT_MAX_ATTEMPTS = 3;
const DEFAULT_RETRY_BASE_DELAY_MS = 500;

const RETRYABLE_STATUS = new Set([408, 429, 500, 502, 503, 504]);

export interface ExchangeRateProviderConfig {
  /** Optional. Absent means the keyless endpoint, which still returns real rates. */
  apiKey?: string;
  baseUrl?: string;
  timeoutMs?: number;
  maxAttempts?: number;
  /** Exposed so tests do not sit through real backoff. */
  retryBaseDelayMs?: number;
}

/**
 * Both endpoint variants, in one schema. The keyless response calls the map
 * `rates`; the keyed one calls it `conversion_rates`. Everything else matches,
 * so accepting either is cheaper than maintaining two providers.
 */
const responseSchema = z.object({
  result: z.string().nullish(),
  "error-type": z.string().nullish(),
  base_code: z.string().nullish(),
  time_last_update_unix: z.number().nullish(),
  rates: z.record(z.string(), z.number()).nullish(),
  conversion_rates: z.record(z.string(), z.number()).nullish(),
});

export class ExchangeRateApiProvider implements FxProvider {
  readonly source = "exchangerate-api.com";

  private readonly apiKey: string | undefined;
  private readonly baseUrl: string | undefined;
  private readonly timeoutMs: number;
  private readonly maxAttempts: number;
  private readonly retryBaseDelayMs: number;

  constructor(config: ExchangeRateProviderConfig = {}) {
    this.apiKey = config.apiKey;
    this.baseUrl = config.baseUrl;
    this.timeoutMs = config.timeoutMs ?? DEFAULT_TIMEOUT_MS;
    this.maxAttempts = Math.max(1, config.maxAttempts ?? DEFAULT_MAX_ATTEMPTS);
    this.retryBaseDelayMs = config.retryBaseDelayMs ?? DEFAULT_RETRY_BASE_DELAY_MS;
  }

  async fetchRates(baseCurrency: string, symbols: readonly string[]): Promise<FxRateSet> {
    const base = baseCurrency.toUpperCase();
    const body = await this.get(this.buildUrl(base));

    const parsed = responseSchema.safeParse(body);
    if (!parsed.success) {
      logger.error("fx.exchangerate.schema_mismatch", { issues: parsed.error.issues });
      throw new ExternalServiceError("exchangerate-api", mn.errors.fxUnavailable, parsed.error);
    }

    // The API reports failures in a 200 body, so the status code alone does not
    // tell us whether this worked.
    if (parsed.data.result && parsed.data.result !== "success") {
      logger.error("fx.exchangerate.rejected", {
        result: parsed.data.result,
        errorType: parsed.data["error-type"],
      });
      throw new ExternalServiceError("exchangerate-api", mn.errors.fxUnavailable);
    }

    const raw = parsed.data.conversion_rates ?? parsed.data.rates;
    if (!raw) {
      logger.error("fx.exchangerate.no_rates", { baseCurrency: base });
      throw new ExternalServiceError("exchangerate-api", mn.errors.fxUnavailable);
    }

    const rates: Record<string, string> = {};
    const missing: string[] = [];

    for (const symbol of symbols) {
      const value = raw[symbol.toUpperCase()];

      if (typeof value !== "number" || !Number.isFinite(value) || value <= 0) {
        missing.push(symbol);
        continue;
      }

      rates[symbol.toUpperCase()] = toRateString(value);
    }

    // A silently absent MNT rate would strand every quote in the product, so a
    // partial answer is refused rather than stored. Naming the gap is what lets
    // an operator tell "the feed is down" from "the feed dropped a currency".
    if (missing.length > 0) {
      logger.error("fx.exchangerate.missing_symbols", { baseCurrency: base, missing });
      throw new ExternalServiceError("exchangerate-api", mn.errors.fxUnavailable);
    }

    return {
      baseCurrency: parsed.data.base_code?.toUpperCase() ?? base,
      rates,
      quotedAt: parsed.data.time_last_update_unix
        ? new Date(parsed.data.time_last_update_unix * 1000)
        : new Date(),
      source: this.source,
    };
  }

  private buildUrl(baseCurrency: string): string {
    if (this.baseUrl) return `${this.baseUrl.replace(/\/+$/, "")}/${baseCurrency}`;

    return this.apiKey
      ? `${KEYED_BASE_URL}/${this.apiKey}/latest/${baseCurrency}`
      : `${KEYLESS_BASE_URL}/${baseCurrency}`;
  }

  private async get(url: string): Promise<unknown> {
    let lastError: unknown;

    for (let attempt = 1; attempt <= this.maxAttempts; attempt += 1) {
      const controller = new AbortController();
      const timer = setTimeout(
        () => controller.abort(new Error("FX request timed out")),
        this.timeoutMs,
      );

      try {
        const response = await fetch(url, {
          headers: { Accept: "application/json" },
          cache: "no-store",
          signal: controller.signal,
        });

        if (response.ok) return await response.json();

        const detail = await safeText(response);
        lastError = new Error(`FX source responded ${response.status}: ${detail}`);

        if (!RETRYABLE_STATUS.has(response.status) || attempt === this.maxAttempts) {
          // The URL is not logged: on the keyed endpoint the API key is a path
          // segment, and the logger redacts by key name, not by URL.
          logger.error("fx.exchangerate.request_failed", { status: response.status, attempt });
          throw new ExternalServiceError("exchangerate-api", mn.errors.fxUnavailable, lastError);
        }

        logger.warn("fx.exchangerate.retrying", { status: response.status, attempt });
      } catch (error) {
        if (error instanceof ExternalServiceError) throw error;

        lastError = error;

        if (attempt === this.maxAttempts) {
          logger.error("fx.exchangerate.unreachable", { error, attempt });
          throw new ExternalServiceError("exchangerate-api", mn.errors.fxUnavailable, error);
        }

        logger.warn("fx.exchangerate.retrying", { error, attempt });
      } finally {
        clearTimeout(timer);
      }

      await delay(this.retryBaseDelayMs * 2 ** (attempt - 1));
    }

    throw new ExternalServiceError("exchangerate-api", mn.errors.fxUnavailable, lastError);
  }
}

/**
 * JSON gives us a number, so the rate has already been through a double by the
 * time any of our code sees it — there is no string form to preserve.
 *
 * `String(n)` is nonetheless lossless *here*, and the reasoning is worth
 * stating because it does not generalise: JavaScript prints the shortest
 * decimal that round-trips back to the same double, and a double carries about
 * 15–16 significant digits. Real exchange rates against USD are at most five
 * integer digits, leaving ample room for the eight decimal places
 * `Decimal(18,8)` stores. A quantity with more significant digits than that —
 * a money total, say — would not survive this and must never be routed through
 * a number in the first place.
 */
function toRateString(value: number): string {
  return String(value);
}

async function safeText(response: Response): Promise<string> {
  try {
    return (await response.text()).slice(0, 500);
  } catch {
    return "<unreadable body>";
  }
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}
