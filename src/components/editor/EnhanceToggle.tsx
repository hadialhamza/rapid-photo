"use client";

import React from "react";
import { Sparkles } from "lucide-react";

interface EnhanceToggleProps {
  isEnhanced: boolean;
  onToggle: (state: boolean) => void;
  isProcessing: boolean;
}

export const EnhanceToggle = React.memo(function EnhanceToggle({
  isEnhanced,
  onToggle,
  isProcessing,
}: EnhanceToggleProps) {
  return (
    <div className="flex items-center justify-between px-3 py-2.5 rounded-xl border border-border bg-surface">
      <div className="flex items-center gap-2.5 min-w-0">
        <div
          className={`p-1.5 rounded-lg shrink-0 transition-colors ${
            isEnhanced ? "bg-primary/10 text-primary" : "bg-elevated text-muted"
          }`}
        >
          <Sparkles className="h-4 w-4" />
        </div>
        <div className="min-w-0">
          <h4 className="text-xs font-semibold text-foreground leading-tight">
            Auto Enhance
          </h4>
          <p className="text-[11px] text-muted leading-tight">
            Fix lighting & colors
          </p>
        </div>
      </div>

      {/* Custom Switch Toggle */}
      <button
        type="button"
        role="switch"
        aria-checked={isEnhanced}
        disabled={isProcessing}
        onClick={() => onToggle(!isEnhanced)}
        className={`relative inline-flex h-5 w-9 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none disabled:cursor-not-allowed ${
          isEnhanced ? "bg-primary" : "bg-overlay"
        }`}
      >
        <span
          aria-hidden="true"
          className={`pointer-events-none inline-block h-4 w-4 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${
            isEnhanced ? "translate-x-4" : "translate-x-0"
          }`}
        />
      </button>
    </div>
  );
});
