import { describe, expect, it } from "vitest";
import { formatResourceQuantity } from "../src/ui/format-resource-quantity";

describe("formatResourceQuantity", () => {
  it.each([
    [0, "0"],
    [999, "999"],
    [1_000, "1,000"],
    [9_999, "9,999"],
    [10_000, "10.00K"],
    [12_440, "12.44K"],
    [999_999, "1000.00K"],
    [1_000_000, "1.00M"],
    [1_330_000, "1.33M"],
    [1_000_000_000, "1.00G"],
    [1_000_000_000_000, "1.00T"],
    [-12_440, "-12.44K"]
  ])("formats %s as %s", (value, expected) => {
    expect(formatResourceQuantity(value)).toBe(expected);
  });

  it("fails closed for non-finite quantities", () => {
    expect(formatResourceQuantity(Number.NaN)).toBe("—");
    expect(formatResourceQuantity(Number.POSITIVE_INFINITY)).toBe("—");
    expect(formatResourceQuantity(Number.NEGATIVE_INFINITY)).toBe("—");
  });
});
