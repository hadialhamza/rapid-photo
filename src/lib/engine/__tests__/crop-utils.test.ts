import { describe, it, expect } from "vitest";
import { getRadianAngle, getRotatedSize } from "@/lib/engine/crop-utils";

describe("crop-utils rotation helpers", () => {
  it("converts degrees to radians accurately", () => {
    expect(getRadianAngle(0)).toBe(0);
    expect(getRadianAngle(90)).toBeCloseTo(Math.PI / 2, 10);
    expect(getRadianAngle(-45)).toBeCloseTo(-Math.PI / 4, 10);
  });

  it("keeps original dimensions at 0 degrees rotation", () => {
    const size = getRotatedSize(400, 600, 0);
    expect(size.width).toBeCloseTo(400, 6);
    expect(size.height).toBeCloseTo(600, 6);
  });

  it("swaps dimensions at 90 degrees rotation", () => {
    const size = getRotatedSize(400, 600, 90);
    expect(size.width).toBeCloseTo(600, 6);
    expect(size.height).toBeCloseTo(400, 6);
  });

  it("computes bounding box correctly at 45 degrees rotation", () => {
    const size = getRotatedSize(100, 100, 45);
    const expected = 100 * Math.SQRT2;
    expect(size.width).toBeCloseTo(expected, 6);
    expect(size.height).toBeCloseTo(expected, 6);
  });
});
