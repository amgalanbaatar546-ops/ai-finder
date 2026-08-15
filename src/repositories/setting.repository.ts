import "server-only";

import { BaseRepository } from "@/repositories/base.repository";

/**
 * Runtime configuration, editable by an administrator.
 *
 * Distinct from `src/lib/env.ts` on purpose. Environment variables are
 * deployment facts — credentials, connection strings — validated once at boot
 * and changed only by a redeploy. These are *business* levers: the free search
 * allowance, the auto-approval ceiling, the master switch that stops accepting
 * requests. An operator must be able to move them at 2am without an engineer,
 * which is exactly why they live in a table.
 */
export const SettingKey = {
  /** Searches a signed-in customer may run per day before the allowance bites. */
  MAX_FREE_SEARCHES_PER_DAY: "ai.max_free_searches_per_day",
  ACCEPTING_REQUESTS: "orders.accepting_requests",
  /**
   * Spread added to the mid-market rate when quoting a customer, as a fraction.
   * We settle in tögrög but buy in dollars, and the rate we actually get is
   * never the published one — this is the buffer that keeps a quote from going
   * underwater between acceptance and purchase.
   */
  FX_MARGIN: "pricing.fx_margin",
} as const;

class SettingRepository extends BaseRepository {
  /**
   * Reads a numeric setting, falling back when the row is missing or holds
   * something unparseable. A operator typing "ten" into an admin field must
   * degrade to the documented default rather than take the feature down.
   */
  async getNumber(key: string, fallback: number): Promise<number> {
    const row = await this.db.setting.findUnique({ where: { key }, select: { value: true } });
    if (!row) return fallback;

    const parsed = Number(row.value);
    return Number.isFinite(parsed) ? parsed : fallback;
  }

  async getBoolean(key: string, fallback: boolean): Promise<boolean> {
    const row = await this.db.setting.findUnique({ where: { key }, select: { value: true } });
    if (!row) return fallback;

    const value = row.value.trim().toLowerCase();
    if (value === "true" || value === "1") return true;
    if (value === "false" || value === "0") return false;
    return fallback;
  }
}

export const settingRepository = new SettingRepository();
