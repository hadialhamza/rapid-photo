import { describe, it, expect } from "vitest";
import {
  DEFAULT_MANUAL_ADJUSTMENTS,
  hasManualAdjustments,
  applyManualAdjustmentsToImageData,
} from "../manual-adjustments";

describe("manual-adjustments engine", () => {
  it("reports default adjustments accurately with hasManualAdjustments", () => {
    expect(hasManualAdjustments(DEFAULT_MANUAL_ADJUSTMENTS)).toBe(false);
    expect(
      hasManualAdjustments({ brightness: 10, contrast: 0, sharpness: 0 })
    ).toBe(true);
    expect(
      hasManualAdjustments({ brightness: 0, contrast: -5, sharpness: 0 })
    ).toBe(true);
    expect(
      hasManualAdjustments({ brightness: 0, contrast: 0, sharpness: 25 })
    ).toBe(true);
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
    const input = new Uint8ClampedArray([
      240, 100, 10, 255,
    ]);

    const brighter = applyManualAdjustmentsToImageData(input, 1, 1, {
      brightness: 30,
      contrast: 0,
      sharpness: 0,
    });
    expect(Array.from(brighter)).toEqual([255, 130, 40, 255]);

    const darker = applyManualAdjustmentsToImageData(input, 1, 1, {
      brightness: -30,
      contrast: 0,
      sharpness: 0,
    });
    expect(Array.from(darker)).toEqual([210, 70, 0, 255]);
  });

  it("applies contrast around midpoint 128", () => {
    const input = new Uint8ClampedArray([
      178, 78, 128, 255,
    ]);

    const higherContrast = applyManualAdjustmentsToImageData(input, 1, 1, {
      brightness: 0,
      contrast: 50, // factor = 1.5
      sharpness: 0,
    });
    // 128 + (178-128)*1.5 = 203, 128 + (78-128)*1.5 = 53, 128 stays 128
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
      sharpness: 100,
    });
    expect(Array.from(output)).toEqual(Array.from(input));
  });

  it("sharpens interior edge pixels while preserving alpha", () => {
    // 3x3 image with a bright center pixel surrounded by darker pixels
    const input = new Uint8ClampedArray([
      100, 100, 100, 255,  100, 100, 100, 255,  100, 100, 100, 255,
      100, 100, 100, 255,  150, 150, 150, 255,  100, 100, 100, 255,
      100, 100, 100, 255,  100, 100, 100, 255,  100, 100, 100, 255,
    ]);

    const sharpened = applyManualAdjustmentsToImageData(input, 3, 3, {
      brightness: 0,
      contrast: 0,
      sharpness: 50, // s = 0.5 -> center = 150 + 0.5 * (4*150 - 4*100) = 250
    });

    const centerIdx = (1 * 3 + 1) * 4;
    expect(sharpened[centerIdx]).toBe(250);
    expect(sharpened[centerIdx + 1]).toBe(250);
    expect(sharpened[centerIdx + 2]).toBe(250);
    expect(sharpened[centerIdx + 3]).toBe(255);
  });
});
