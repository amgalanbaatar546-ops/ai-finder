import { Prisma } from "@prisma/client";
import { describe, expect, it } from "vitest";

import {
  type LandedCostInput,
  PricingError,
  quoteLandedCost,
  type ParcelDimensionsCm,
} from "./pricing.service";

/**
 * The landed-cost engine produces the figure a customer agrees to pay and we
 * are then committed to. These tests pin the arithmetic itself rather than its
 * plumbing, because every defect here is a real invoice that is wrong — and the
 * ones that matter are systematic: a VAT base computed on the goods alone
 * understates *every* quote, by more the heavier the parcel.
 */

const D = Prisma.Decimal;

function input(overrides: Partial<LandedCostInput> = {}): LandedCostInput {
  return {
    itemPriceUsd: new D("100"),
    marketplaceShippingUsd: new D("10"),
    quantity: 1,
    weightKg: new D("2"),
    dimensionsCm: null,
    shipping: {
      baseFee: new D("15"),
      pricePerKg: new D("8"),
      volumetricDivisor: 5000,
      minTransitDays: 7,
      maxTransitDays: 14,
      currencyCode: "USD",
    },
    customs: {
      dutyRate: new D("0.05"),
      vatRate: new D("0.10"),
      deMinimisValue: new D("0"),
      currencyCode: "USD",
    },
    serviceFee: {
      percentageFee: new D("0.08"),
      flatFee: new D("0"),
      minFee: new D("3"),
      currencyCode: "USD",
    },
    fxUsdToMnt: new D("3450"),
    ...overrides,
  };
}

const BOX: ParcelDimensionsCm = {
  length: new D("40"),
  width: new D("30"),
  height: new D("20"),
};

describe("quoteLandedCost", () => {
  describe("the worked example", () => {
    it("assembles every component of a straightforward order", () => {
      const quote = quoteLandedCost(input());

      // $100 goods + $10 marketplace shipping.
      expect(quote.itemsSubtotalUsd.toString()).toBe("110");
      // $15 base + $8/kg × 2kg.
      expect(quote.internationalShippingUsd.toString()).toBe("31");
      // CIF: goods, their shipping, and the freight to the border.
      expect(quote.customsValueUsd.toString()).toBe("141");
      // 5% of 141.
      expect(quote.customsDutyUsd.toString()).toBe("7.05");
      // 10% of (141 + 7.05) — duty-inclusive, not 10% of 141.
      expect(quote.importVatUsd.toString()).toBe("14.805");
      // 8% of the goods only.
      expect(quote.serviceFeeUsd.toString()).toBe("8");
      expect(quote.totalUsd.toString()).toBe("170.855");
      expect(quote.transitDaysMin).toBe(7);
      expect(quote.transitDaysMax).toBe(14);
    });

    it("converts to whole tögrög, with the parts summing to the headline", () => {
      const quote = quoteLandedCost(input());

      expect(quote.itemsSubtotalMnt.toString()).toBe("379500");
      expect(quote.internationalShippingMnt.toString()).toBe("106950");
      expect(quote.customsDutyMnt.toString()).toBe("24323");
      expect(quote.importVatMnt.toString()).toBe("51077");
      expect(quote.serviceFeeMnt.toString()).toBe("27600");
      expect(quote.totalMnt.toString()).toBe("589450");

      // The itemised breakdown a customer expands must add up to the number
      // they were shown. Converting the total separately would leave it off by
      // a tögrög or two — sloppiness exactly where trust is being asked for.
      const sum = [
        quote.itemsSubtotalMnt,
        quote.internationalShippingMnt,
        quote.customsDutyMnt,
        quote.importVatMnt,
        quote.serviceFeeMnt,
      ].reduce((total, part) => total.plus(part), new D(0));

      expect(sum.toString()).toBe(quote.totalMnt.toString());
    });

    it("pins the exchange rate it used onto the quote", () => {
      // Without this the quote cannot be reproduced once the rate moves, which
      // is what every support conversation about an old order needs.
      expect(quoteLandedCost(input()).fxUsdToMnt.toString()).toBe("3450");
    });
  });

  describe("customs", () => {
    it("charges VAT on the duty-inclusive value, not on the goods", () => {
      const quote = quoteLandedCost(
        input({ customs: { ...input().customs, dutyRate: new D("0.20") } }),
      );

      // duty = 141 × 0.20 = 28.20; VAT = (141 + 28.20) × 0.10 = 16.92.
      // The intuitive-but-wrong reading would give 14.10 here.
      expect(quote.customsDutyUsd.toString()).toBe("28.2");
      expect(quote.importVatUsd.toString()).toBe("16.92");
    });

    it("waives duty at or below de minimis but still charges VAT", () => {
      const quote = quoteLandedCost(
        input({ customs: { ...input().customs, deMinimisValue: new D("200") } }),
      );

      expect(quote.dutyExemptedByDeMinimis).toBe(true);
      expect(quote.customsDutyUsd.toString()).toBe("0");
      // The schema defines de minimis as a duty threshold. VAT is unaffected.
      expect(quote.importVatUsd.toString()).toBe("14.1");
    });

    it("treats de minimis as a threshold, not an allowance", () => {
      // One cent above the threshold, the *whole* value becomes dutiable —
      // not merely the excess.
      const quote = quoteLandedCost(
        input({ customs: { ...input().customs, deMinimisValue: new D("140.99") } }),
      );

      expect(quote.dutyExemptedByDeMinimis).toBe(false);
      expect(quote.customsDutyUsd.toString()).toBe("7.05");
    });
  });

  describe("freight", () => {
    it("bills volumetric weight when a parcel is bulkier than it is heavy", () => {
      const quote = quoteLandedCost(input({ dimensionsCm: BOX }));

      // 40 × 30 × 20 = 24,000 cm³ ÷ 5000 = 4.8 kg, against 2 kg actual.
      expect(quote.volumetricWeightKg?.toString()).toBe("4.8");
      expect(quote.chargeableWeightKg.toString()).toBe("4.8");
      expect(quote.internationalShippingUsd.toString()).toBe("53.4");
    });

    it("keeps the actual weight when the parcel is dense", () => {
      const quote = quoteLandedCost({ ...input(), weightKg: new D("9"), dimensionsCm: BOX });

      expect(quote.volumetricWeightKg?.toString()).toBe("4.8");
      expect(quote.chargeableWeightKg.toString()).toBe("9");
    });

    it("charges a larger divisor less for the same box", () => {
      const base = input();
      const quote = quoteLandedCost({
        ...base,
        dimensionsCm: BOX,
        shipping: { ...base.shipping, volumetricDivisor: 6000 },
      });

      expect(quote.volumetricWeightKg?.toString()).toBe("4");
    });
  });

  describe("quantity", () => {
    it("multiplies goods and freight weight together", () => {
      const quote = quoteLandedCost(input({ quantity: 3 }));

      // Three items is three parcels' worth of freight, not one.
      expect(quote.chargeableWeightKg.toString()).toBe("6");
      // 3 × $100 goods + $10 marketplace shipping.
      expect(quote.itemsSubtotalUsd.toString()).toBe("310");
      // $15 + $8 × 6kg.
      expect(quote.internationalShippingUsd.toString()).toBe("63");
      // 8% of the goods, which is now $300.
      expect(quote.serviceFeeUsd.toString()).toBe("24");
    });

    it("rejects a quantity that is not a positive whole number", () => {
      expect(() => quoteLandedCost(input({ quantity: 0 }))).toThrow(PricingError);
      expect(() => quoteLandedCost(input({ quantity: -1 }))).toThrow(PricingError);
      expect(() => quoteLandedCost(input({ quantity: 1.5 }))).toThrow(PricingError);
    });
  });

  describe("our commission", () => {
    it("applies the floor when the percentage yields less", () => {
      const quote = quoteLandedCost(input({ itemPriceUsd: new D("10") }));

      // 8% of $10 is $0.80; a $4 order still costs us the work of importing it.
      expect(quote.serviceFeeUsd.toString()).toBe("3");
    });

    it("adds the flat component before testing the floor", () => {
      const base = input();
      const quote = quoteLandedCost({
        ...base,
        itemPriceUsd: new D("10"),
        serviceFee: { ...base.serviceFee, flatFee: new D("2.5") },
      });

      // 0.80 + 2.50 = 3.30, which clears the $3 floor on its own.
      expect(quote.serviceFeeUsd.toString()).toBe("3.3");
    });

    it("is charged on the goods, never on the taxes", () => {
      const base = input();
      const quote = quoteLandedCost({
        ...base,
        customs: { ...base.customs, dutyRate: new D("0.5"), vatRate: new D("0.5") },
      });

      // Punitive duty and VAT; the commission is unchanged, because we take a
      // margin on what we buy and not on what the state collects.
      expect(quote.serviceFeeUsd.toString()).toBe("8");
    });
  });

  describe("honesty of the total", () => {
    it("marks a quote incomplete when the marketplace did not publish shipping", () => {
      const quote = quoteLandedCost(input({ marketplaceShippingUsd: null }));

      expect(quote.hasCompleteShipping).toBe(false);
      // The unquoted leg is excluded rather than guessed at — $100 of goods,
      // not $110.
      expect(quote.itemsSubtotalUsd.toString()).toBe("100");
    });

    it("marks a quote complete when every leg is a quoted figure", () => {
      expect(quoteLandedCost(input()).hasCompleteShipping).toBe(true);
      // Free shipping is a quoted zero, not a missing value.
      expect(
        quoteLandedCost(input({ marketplaceShippingUsd: new D("0") })).hasCompleteShipping,
      ).toBe(true);
    });
  });

  describe("reference data defects", () => {
    it("refuses a shipping rate that is not denominated in USD", () => {
      const base = input();
      expect(() =>
        quoteLandedCost({ ...base, shipping: { ...base.shipping, currencyCode: "CNY" } }),
      ).toThrow(PricingError);
    });

    it("refuses non-USD customs and fee rows too", () => {
      const base = input();
      expect(() =>
        quoteLandedCost({ ...base, customs: { ...base.customs, currencyCode: "MNT" } }),
      ).toThrow(PricingError);
      expect(() =>
        quoteLandedCost({ ...base, serviceFee: { ...base.serviceFee, currencyCode: "EUR" } }),
      ).toThrow(PricingError);
    });
  });
});
