import React from "react";
import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen, fireEvent, cleanup } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { ManualAdjustmentsPanel } from "../ManualAdjustmentsPanel";
import { DEFAULT_MANUAL_ADJUSTMENTS } from "@/lib/engine/manual-adjustments";

afterEach(cleanup);

describe("ManualAdjustmentsPanel", () => {
  it("renders brightness, contrast, and sharpness sliders with current values", () => {
    render(
      <ManualAdjustmentsPanel
        adjustments={{ brightness: 15, contrast: -10, sharpness: 30 }}
        onChange={vi.fn()}
        onReset={vi.fn()}
      />
    );

    expect(screen.getByRole("slider", { name: /brightness/i })).toHaveValue("15");
    expect(screen.getByRole("slider", { name: /contrast/i })).toHaveValue("-10");
    expect(screen.getByRole("slider", { name: /sharpness/i })).toHaveValue("30");

    expect(screen.getByText("+15")).toBeInTheDocument();
    expect(screen.getByText("-10")).toBeInTheDocument();
    expect(screen.getByText("30")).toBeInTheDocument();
  });

  it("calls onChange with key and numeric value when slider changes", () => {
    const onChange = vi.fn();
    render(
      <ManualAdjustmentsPanel
        adjustments={DEFAULT_MANUAL_ADJUSTMENTS}
        onChange={onChange}
        onReset={vi.fn()}
      />
    );

    fireEvent.change(screen.getByRole("slider", { name: /brightness/i }), {
      target: { value: "20" },
    });
    expect(onChange).toHaveBeenCalledWith("brightness", 20);

    fireEvent.change(screen.getByRole("slider", { name: /sharpness/i }), {
      target: { value: "45" },
    });
    expect(onChange).toHaveBeenCalledWith("sharpness", 45);
  });

  it("disables Reset at defaults and calls onReset when clicked with changes", () => {
    const onReset = vi.fn();
    const { rerender } = render(
      <ManualAdjustmentsPanel
        adjustments={DEFAULT_MANUAL_ADJUSTMENTS}
        onChange={vi.fn()}
        onReset={onReset}
      />
    );

    expect(screen.getByRole("button", { name: /reset/i })).toBeDisabled();

    rerender(
      <ManualAdjustmentsPanel
        adjustments={{ brightness: 10, contrast: 0, sharpness: 0 }}
        onChange={vi.fn()}
        onReset={onReset}
      />
    );

    const resetBtn = screen.getByRole("button", { name: /reset/i });
    expect(resetBtn).not.toBeDisabled();
    fireEvent.click(resetBtn);
    expect(onReset).toHaveBeenCalledTimes(1);
  });

  it("disables all sliders and reset button when disabled prop is true", () => {
    render(
      <ManualAdjustmentsPanel
        adjustments={{ brightness: 10, contrast: 5, sharpness: 20 }}
        onChange={vi.fn()}
        onReset={vi.fn()}
        disabled
      />
    );

    for (const slider of screen.getAllByRole("slider")) {
      expect(slider).toBeDisabled();
    }
    expect(screen.getByRole("button", { name: /reset/i })).toBeDisabled();
  });
});
