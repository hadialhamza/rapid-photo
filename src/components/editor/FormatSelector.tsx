"use client";

import { SUPPORTED_FORMATS, PhotoFormat } from "@/lib/constants/photo-formats";
import { cn } from "@/lib/utils";
import { Check } from "lucide-react";
import Image from "next/image";

interface FormatSelectorProps {
  selectedFormatId: string;
  onSelect: (format: PhotoFormat) => void;
  className?: string;
}

export function FormatSelector({
  selectedFormatId,
  onSelect,
  className,
}: FormatSelectorProps) {
  return (
    <div className={cn("grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-2", className)}>
      {SUPPORTED_FORMATS.map((format) => {
        const isSelected = format.id === selectedFormatId;
        return (
          <button
            key={format.id}
            type="button"
            onClick={() => onSelect(format)}
            className={cn(
              "flex items-center gap-3 w-full rounded-xl border px-3 py-2.5 text-left transition-colors duration-150 focus:outline-none",
              isSelected
                ? "border-primary bg-primary/10 ring-1 ring-primary/40"
                : "border-border bg-surface hover:border-border-hover hover:bg-elevated"
            )}
          >
            <div className="relative h-6 w-8 shrink-0 overflow-hidden rounded-sm border border-border/50 shadow-sm">
              <Image
                src={`https://flagcdn.com/w40/${format.isoCode.toLowerCase()}.png`}
                alt={`${format.country} flag`}
                fill
                className="object-cover"
                unoptimized
              />
            </div>

            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5">
                <span className="text-sm font-semibold text-foreground truncate">
                  {format.country}
                </span>
              </div>
              <p className="text-xs text-muted truncate">
                {format.type} Size ·{" "}
                <span className="text-subtle tabular-nums">
                  {format.widthPx}×{format.heightPx}px
                </span>
              </p>
            </div>

            <div
              className={cn(
                "flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-colors",
                isSelected
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border-hover/60 bg-transparent"
              )}
              aria-hidden="true"
            >
              {isSelected && <Check className="h-3 w-3" />}
            </div>
          </button>
        );
      })}
    </div>
  );
}
