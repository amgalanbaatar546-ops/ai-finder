import { describe, expect, it } from "vitest";

import {
  formatCurrency,
  formatDayRange,
  formatFileSize,
  formatPercent,
  initialsOf,
  truncate,
} from "@/utils/format";

/**
 * Currency assertions mostly use `toContain` rather than exact string equality:
 * the digits are what carries the meaning, and grouping wording still comes
 * from ICU, which shifts between Node versions.
 *
 * The symbol is the exception — it is pinned exactly, because it is ours rather
 * than ICU's and both sides of a hydration boundary must print it identically.
 *
 * The default locale is `mn-MN`, so these also pin the Mongolian output — the
 * compact suffix is "сая", not "M", and getting that wrong would print a
 * misleading price to every customer.
 */
describe("formatCurrency", () => {
  it("renders tögrög with no decimal places", () => {
    const output = formatCurrency(1_273_000, "MNT");

    expect(output).toContain("1,273,000");
    expect(output).not.toContain(".00");
  });

  it("prints the tögrög symbol whatever currency data the runtime carries", () => {
    // Regression guard for a hydration mismatch: a runtime with no Mongolian
    // currency data falls back to the ISO code, so the server rendered
    // "₮ 145,000" and the browser "MNT 145,000" and React threw away the
    // server tree. `en-US` is exactly that runtime, reproducibly — its ICU has
    // no ₮ for MNT — so both calls below must still agree, down to the space.
    expect(formatCurrency(145_000, "MNT")).toBe("₮\u00a0145,000");
    expect(formatCurrency(145_000, "MNT", { locale: "en-US" })).toBe("₮\u00a0145,000");
  });

  it("renders USD with two decimal places", () => {
    expect(formatCurrency(42.5, "USD")).toContain("42.50");
  });

  it("keeps one significant fraction digit when compacting a zero-decimal currency", () => {
    // Regression guard: applying MNT's zero-decimal rule to compact notation
    // rounded ₮1,500,000 up to "₮2 сая".
    expect(formatCurrency(1_500_000, "MNT", { compact: true })).toMatch(/1[.,]5/);
  });

  it("uses Mongolian compact wording by default", () => {
    expect(formatCurrency(1_500_000, "MNT", { compact: true })).toContain("сая");
  });

  it("honours an explicit locale override", () => {
    expect(formatCurrency(1_500_000, "MNT", { compact: true, locale: "en-US" })).toMatch(/1\.5M/);
  });
});

describe("formatPercent", () => {
  it("treats the input as a fraction, matching how rates are stored", () => {
    expect(formatPercent(0.05)).toBe("5%");
    expect(formatPercent(0.1)).toBe("10%");
    expect(formatPercent(0.085, "en-US", 1)).toBe("8.5%");
  });
});

/**
 * The unit word is injected from the dictionary rather than baked into the
 * helper, so these tests pass the same labels a component would.
 */
describe("formatDayRange", () => {
  const labels = { days: "хоног", unavailable: "Тооцоолол алга" };

  it("collapses an identical range to a single figure", () => {
    expect(formatDayRange(5, 5, labels)).toBe("5 хоног");
  });

  it("renders a span with an en dash", () => {
    expect(formatDayRange(3, 7, labels)).toBe("3–7 хоног");
  });

  it("tolerates a half-known range", () => {
    expect(formatDayRange(4, null, labels)).toBe("4 хоног");
    expect(formatDayRange(null, 9, labels)).toBe("9 хоног");
  });

  it("never invents an estimate it does not have", () => {
    expect(formatDayRange(null, null, labels)).toBe("Тооцоолол алга");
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

  it("handles Cyrillic product names", () => {
    const result = truncate("Утасгүй чихэвч шуугиан намсгах функцтэй загвар", 20);
    expect(result.endsWith("…")).toBe(true);
  });
});

describe("initialsOf", () => {
  it("uses both parts of a full name", () => {
    expect(initialsOf("Бат Эрдэнэ", null)).toBe("БЭ");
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
