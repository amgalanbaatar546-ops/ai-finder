import { describe, expect, it } from "vitest";

import { formatOrderNumber, slugify, uniqueSlug } from "@/utils/slug";

describe("slugify", () => {
  it("lowercases and hyphenates", () => {
    expect(slugify("Sony WH-1000XM5 Headphones")).toBe("sony-wh-1000xm5-headphones");
  });

  it("strips diacritics rather than dropping the letter", () => {
    expect(slugify("Café Crème")).toBe("cafe-creme");
  });

  it("collapses punctuation runs into a single separator", () => {
    expect(slugify("Nike Air Max 90 — Men's / White")).toBe("nike-air-max-90-men-s-white");
  });

  it("never leaves a leading or trailing hyphen", () => {
    expect(slugify("  ...iPhone 15 Pro!!!  ")).toBe("iphone-15-pro");
  });

  it("returns empty for scripts with no Latin equivalent", () => {
    // Not a bug: `uniqueSlug` is what guarantees a usable URL in this case.
    expect(slugify("ワイヤレスイヤホン")).toBe("");
  });

  it("caps length so a URL stays reasonable", () => {
    expect(slugify("a".repeat(200)).length).toBeLessThanOrEqual(60);
  });
});

describe("uniqueSlug", () => {
  it("appends entropy so two identical names cannot collide", () => {
    const first = uniqueSlug("Wireless Mouse");
    const second = uniqueSlug("Wireless Mouse");

    expect(first).not.toBe(second);
    expect(first.startsWith("wireless-mouse-")).toBe(true);
  });

  it("still produces a usable slug for a non-Latin name", () => {
    const slug = uniqueSlug("ワイヤレスイヤホン");

    expect(slug).toMatch(/^item-[a-z0-9]{10}$/);
  });
});

describe("formatOrderNumber", () => {
  it("zero-pads to a fixed width so references sort lexicographically", () => {
    expect(formatOrderNumber(123, new Date("2026-03-01T00:00:00Z"))).toBe("ASF-2026-000123");
    expect(formatOrderNumber(1, new Date("2026-03-01T00:00:00Z"))).toBe("ASF-2026-000001");
  });
});
