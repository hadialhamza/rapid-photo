import { Button } from "@/components/ui/Button";
import { EnhanceToggle } from "@/components/editor/EnhanceToggle";
import { NoisewareToggle } from "@/components/editor/NoisewareToggle";
import { ManualAdjustmentsPanel } from "@/components/editor/ManualAdjustmentsPanel";
import type { ManualAdjustments } from "@/lib/engine/manual-adjustments";

interface RightSidebarProps {
  croppedImageUrl: string | null;
  bgProcessing: boolean;

  isEnhanced: boolean;
  isEnhancing: boolean;
  onToggleEnhance: (state: boolean) => void;

  isSmoothed: boolean;
  isSmoothing: boolean;
  onToggleSmooth: (state: boolean) => void;

  manualAdjustments: ManualAdjustments;
  onManualAdjustmentChange: (key: keyof ManualAdjustments, value: number) => void;
  onResetManualAdjustments: () => void;

  onContinueToExport: () => void;
}

export function RightSidebar({
  croppedImageUrl,
  bgProcessing,
  isEnhanced,
  isEnhancing,
  onToggleEnhance,
  isSmoothed,
  isSmoothing,
  onToggleSmooth,
  manualAdjustments,
  onManualAdjustmentChange,
  onResetManualAdjustments,
  onContinueToExport,
}: RightSidebarProps) {
  const controlsDisabled = !croppedImageUrl || bgProcessing;

  return (
    <div className="space-y-6">
      <section className={controlsDisabled ? "opacity-60 pointer-events-none" : ""}>
        <h3 className="text-xs font-semibold uppercase text-muted mb-3">
          Auto Adjustments
        </h3>
        <div className="flex flex-col gap-3">
          <EnhanceToggle
            isEnhanced={isEnhanced}
            onToggle={onToggleEnhance}
            isProcessing={isEnhancing && !isSmoothing}
          />
          <NoisewareToggle
            isSmoothed={isSmoothed}
            onToggle={onToggleSmooth}
            isProcessing={isSmoothing}
          />
        </div>
      </section>

      <section>
        <h3 className="text-xs font-semibold uppercase text-muted mb-3">
          Fine Tune
        </h3>
        <ManualAdjustmentsPanel
          adjustments={manualAdjustments}
          onChange={onManualAdjustmentChange}
          onReset={onResetManualAdjustments}
          disabled={controlsDisabled}
        />
        {!croppedImageUrl && (
          <p className="mt-2 text-xs text-muted-foreground">
            Crop your photo to unlock adjustments and export.
          </p>
        )}
      </section>

      <section className="pt-4 border-t border-border/50">
        <Button
          className="w-full"
          disabled={controlsDisabled}
          onClick={onContinueToExport}
        >
          Continue to Export
        </Button>
      </section>
    </div>
  );
}
