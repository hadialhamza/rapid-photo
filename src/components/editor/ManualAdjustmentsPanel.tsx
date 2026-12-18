"use client";

import React from "react";
import { RotateCcw } from "lucide-react";
import { RangeSlider } from "@/components/ui/RangeSlider";
import {
  hasManualAdjustments,
  type ManualAdjustments,
} from "@/lib/engine/manual-adjustments";

interface AdjustmentControlConfig {
  key: keyof ManualAdjustments;
  label: string;
  min: number;
  max: number;
  signed: boolean;
}

const ADJUSTMENT_CONTROLS: AdjustmentControlConfig[] = [
  { key: "brightness", label: "Brightness", min: -50, max: 50, signed: true },
  { key: "contrast", label: "Contrast", min: -50, max: 50, signed: true },
  { key: "sharpness", label: "Sharpness", min: 0, max: 100, signed: false },
];

interface ManualAdjustmentsPanelProps {
  adjustments: ManualAdjustments;
  onChange: (key: keyof ManualAdjustments, value: number) => void;
  onReset: () => void;
  disabled?: boolean;
}

export function ManualAdjustmentsPanel({
  adjustments,
  onChange,
  onReset,
  disabled = false,
}: ManualAdjustmentsPanelProps) {
  const canReset = !disabled && hasManualAdjustments(adjustments);

  return (
    <div className="space-y-4 rounded-xl border border-border bg-surface p-4">
      <div className="flex items-center justify-between">
        <h4 className="text-sm font-semibold text-foreground">
          Manual Adjustments
        </h4>
        <button
          type="button"
          onClick={onReset}
          disabled={!canReset}
          className="inline-flex items-center gap-1 text-xs font-medium text-muted-foreground hover:text-foreground transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
        >
          <RotateCcw className="h-3 w-3" />
          Reset
        </button>
      </div>

      <div className="space-y-3.5">
        {ADJUSTMENT_CONTROLS.map(({ key, label, min, max, signed }) => {
          const value = adjustments[key];
          const displayValue = signed && value > 0 ? `+${value}` : `${value}`;
          const inputId = `manual-adjust-${key}`;

          return (
            <div key={key} className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <label
                  htmlFor={inputId}
                  className="font-medium text-foreground"
                >
                  {label}
                </label>
                <span className="tabular-nums text-muted-foreground">
                  {displayValue}
                </span>
              </div>
              <RangeSlider
                id={inputId}
                min={min}
                max={max}
                step={1}
                value={value}
                disabled={disabled}
                aria-label={label}
                onChange={(e) => onChange(key, Number(e.target.value))}
                className="w-full"
              />
            </div>
          );
        })}
      </div>
    </div>
  );
}
