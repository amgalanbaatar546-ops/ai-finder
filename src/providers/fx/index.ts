import "server-only";

import { env } from "@/lib/env";

import { ExchangeRateApiProvider } from "./exchangerate.provider";
import type { FxProvider } from "./types";

/**
 * FX provider resolution.
 *
 * There is one source today and it needs no credential, so unlike the AI layer
 * this cannot fail to resolve. `EXCHANGE_RATE_API_KEY` upgrades the same
 * provider from the keyless daily endpoint to the authenticated hourly one
 * rather than selecting a different vendor — which is why it is not modelled as
 * a provider switch.
 */

let cached: FxProvider | null = null;

export function getFxProvider(): FxProvider {
  cached ??= new ExchangeRateApiProvider({ apiKey: env.EXCHANGE_RATE_API_KEY });
  return cached;
}

/** Discards the memoised provider. Tests only. */
export function resetFxProvider(): void {
  cached = null;
}

export type { FxProvider, FxRateSet } from "./types";
export { REQUIRED_CURRENCIES } from "./types";
