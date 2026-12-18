export function LoadingOverlay({
  message,
  showPulse = false,
  progress,
}: {
  message: string;
  showPulse?: boolean;
  progress?: number;
}) {
  const clampedProgress =
    typeof progress === "number"
      ? Math.min(100, Math.max(0, Math.round(progress)))
      : null;

  return (
    <div className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-background/70 backdrop-blur-md transition-all">
      <div className="relative mb-6">
        <div className="h-16 w-16 rounded-full border-4 border-primary/20 border-t-primary animate-spin" />
        {showPulse && (
          <div className="absolute inset-0 h-16 w-16 rounded-full border-4 border-primary/10 animate-ping" />
        )}
      </div>
      <p className="font-medium text-sm text-foreground animate-in fade-in duration-500 text-center px-4">
        {message}
      </p>
      {clampedProgress !== null && clampedProgress > 0 && (
        <div className="mt-3 w-56 max-w-[80%] space-y-1">
          <div
            role="progressbar"
            aria-valuenow={clampedProgress}
            aria-valuemin={0}
            aria-valuemax={100}
            className="h-1.5 w-full overflow-hidden rounded-full bg-primary/15"
          >
            <div
              className="h-full rounded-full bg-primary transition-all duration-300"
              style={{ width: `${clampedProgress}%` }}
            />
          </div>
          <p className="text-[11px] font-medium text-muted text-center">
            {clampedProgress}%
          </p>
        </div>
      )}
      <p className="text-xs text-muted mt-2">Please wait...</p>
    </div>
  );
}
