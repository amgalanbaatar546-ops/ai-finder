import { describe, expect, it } from "vitest";

import {
  formatDayRange,
  formatFileSize,
  formatPercent,
  initialsOf,
  truncate,
} from "@/utils/format";

/**
 * Currency assertions use `toContain` rather than exact string equality: `Intl`
 * emits a non-breaking space between symbol and value, and the exact glyph
 * varies by ICU version. Asserting on the digits keeps the test meaningful
 * without making it fail on a Node upgrade.
 */
describe("formatCurrency", () => {
  it("renders tögrög with no decimal places", async () => {
    const { formatCurrency } = await import("@/utils/format");
    const output = formatCurrency(1_273_000, "MNT");

    expect(output).toContain("1,273,000");
    expect(output).not.toContain(".00");
  });

  it("renders USD with two decimal places", async () => {
    const { formatCurrency } = await import("@/utils/format");
    expect(formatCurrency(42.5, "USD")).toContain("42.50");
  });

  it("keeps zero-decimal currencies intact when compacted", async () => {
    const { formatCurrency } = await import("@/utils/format");
    expect(formatCurrency(1_500_000, "MNT", { compact: true })).toMatch(/1\.5M/);
  });
});

describe("formatPercent", () => {
  it("treats the input as a fraction, matching how rates are stored", () => {
    expect(formatPercent(0.05)).toBe("5%");
    expect(formatPercent(0.1)).toBe("10%");
    expect(formatPercent(0.085, "en-US", 1)).toBe("8.5%");
  });
});

describe("formatDayRange", () => {
  it("collapses an identical range to a single figure", () => {
    expect(formatDayRange(5, 5)).toBe("5 days");
  });

  it("renders a span with an en dash", () => {
    expect(formatDayRange(3, 7)).toBe("3–7 days");
  });

  it("tolerates a half-known range", () => {
    expect(formatDayRange(4, null)).toBe("4 days");
    expect(formatDayRange(null, 9)).toBe("9 days");
  });

  it("never invents an estimate it does not have", () => {
    expect(formatDayRange(null, null)).toBe("Estimate unavailable");
  });
});

describe("truncate", () => {
  it("leaves short strings untouched", () => {
    expect(truncate("Wireless headphones", 40)).toBe("Wireless headphones");
  });

  it("breaks on a word boundary", () => {
    const result = truncate("Sony WH-1000XM5 wireless noise cancelling headphones", 30);
    expect(result.endsWith("…")).toBe(true);
    expect(result.length).toBeLessThanOrEqual(31);
    expect(result).not.toContain("cancell…");
  });
});

describe("initialsOf", () => {
  it("uses both parts of a full name", () => {
    expect(initialsOf("Bat Erdene", null)).toBe("BE");
  });

  it("falls back to the email local part", () => {
    expect(initialsOf(null, "khulan@example.com")).toBe("KH");
  });

  it("degrades safely with nothing to work from", () => {
    expect(initialsOf(null, null)).toBe("?");
  });
});

describe("formatFileSize", () => {
  it("scales units for upload feedback", () => {
    expect(formatFileSize(512)).toBe("512 B");
    expect(formatFileSize(2048)).toBe("2 KB");
    expect(formatFileSize(5 * 1024 * 1024)).toBe("5.0 MB");
  });
});
