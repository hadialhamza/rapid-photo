import { describe, it, expect } from "vitest";
import {
  DEFAULT_MANUAL_ADJUSTMENTS,
  hasManualAdjustments,
  applyManualAdjustmentsToImageData,
} from "../manual-adjustments";

describe("manual-adjustments engine", () => {
  it("reports default adjustments accurately with hasManualAdjustments", () => {
    expect(hasManualAdjustments(DEFAULT_MANUAL_ADJUSTMENTS)).toBe(false);
    expect(hasManualAdjustments({ brightness: 10, contrast: 0 })).toBe(true);
    expect(hasManualAdjustments({ brightness: 0, contrast: -5 })).toBe(true);
  });

  it("leaves pixel data unchanged for default adjustments (identity)", () => {
    const input = new Uint8ClampedArray([
      100, 120, 140, 255,
      200, 50, 10, 255,
    ]);
    const output = applyManualAdjustmentsToImageData(
      input,
      2,
      1,
      DEFAULT_MANUAL_ADJUSTMENTS
    );
    expect(Array.from(output)).toEqual(Array.from(input));
  });

  it("applies positive and negative brightness and clamps to 0-255", () => {
    const input = new Uint8ClampedArray([240, 100, 10, 255]);

    const brighter = applyManualAdjustmentsToImageData(input, 1, 1, {
      brightness: 30,
      contrast: 0,
    });
    expect(Array.from(brighter)).toEqual([255, 130, 40, 255]);

    const darker = applyManualAdjustmentsToImageData(input, 1, 1, {
      brightness: -30,
      contrast: 0,
    });
    expect(Array.from(darker)).toEqual([210, 70, 0, 255]);
  });

  it("applies contrast around midpoint 128", () => {
    const input = new Uint8ClampedArray([178, 78, 128, 255]);

    const higherContrast = applyManualAdjustmentsToImageData(input, 1, 1, {
      brightness: 0,
      contrast: 50, // factor = 1.5
    });
    expect(Array.from(higherContrast)).toEqual([203, 53, 128, 255]);
  });

  it("preserves fully transparent pixels across all adjustments", () => {
    const input = new Uint8ClampedArray([
      100, 100, 100, 0,
      200, 200, 200, 0,
      50, 50, 50, 0,
    ]);
    const output = applyManualAdjustmentsToImageData(input, 3, 1, {
      brightness: 40,
      contrast: 40,
    });
    expect(Array.from(output)).toEqual(Array.from(input));
  });
});
