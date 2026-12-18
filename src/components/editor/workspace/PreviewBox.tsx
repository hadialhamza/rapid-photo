import React from "react";
import { FaceOverlay } from "@/components/editor/FaceOverlay";
import { LoadingOverlay } from "./LoadingOverlay";
import type { EditorStep } from "@/store/editor-store";
import type { FaceDetectionResult } from "@/lib/engine/face-detector";
import type { CropArea } from "@/lib/engine/smart-crop";

interface PreviewBoxProps {
  step: EditorStep;
  previewSrc: string | null;
  croppedImageUrl: string | null;
  faceResult: FaceDetectionResult | null;
  cropArea: CropArea | null;
  imageSize: { width: number; height: number } | null;
  bgProcessing: boolean;
  bgProgress: number;
  bgProgressMessage: string;
}

export const PreviewBox = React.memo(function PreviewBox({
  step,
  previewSrc,
  croppedImageUrl,
  faceResult,
  cropArea,
  imageSize,
  bgProcessing,
  bgProgress,
  bgProgressMessage,
}: PreviewBoxProps) {
  return (
    <div className="relative h-120 w-full rounded-2xl border border-border bg-surface overflow-hidden shadow-inner">
      {previewSrc ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={previewSrc}
          alt="Preview"
          decoding="sync"
          className="h-full w-full object-contain"
        />
      ) : null}

      {/* Face Overlay (only on original image) */}
      {!croppedImageUrl && faceResult && cropArea && imageSize && (
        <FaceOverlay
          faceResult={faceResult}
          cropArea={cropArea}
          imageWidth={imageSize.width}
          imageHeight={imageSize.height}
        />
      )}

      {/* Loading Overlays */}
      {step === "detecting" && <LoadingOverlay message="Detecting face..." />}
      {step === "processing-crop" && (
        <LoadingOverlay message="Resizing to target dimensions..." />
      )}
      {bgProcessing && (
        <LoadingOverlay
          message={bgProgressMessage}
          progress={bgProgress}
          showPulse
        />
      )}
    </div>
  );
});
