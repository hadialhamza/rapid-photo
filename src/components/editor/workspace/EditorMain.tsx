import React from "react";
import { UploadZone } from "@/components/editor/UploadZone";
import { CropEditor } from "@/components/editor/CropEditor";
import { PreviewBox } from "./PreviewBox";
import { Button } from "@/components/ui/Button";
import { CheckCircle2, AlertCircle, ArrowLeft, Crop as CropIcon } from "lucide-react";
import type { CropTransform, EditorStep } from "@/store/editor-store";
import type { PhotoFormat } from "@/lib/constants/photo-formats";
import type { FaceDetectionResult } from "@/lib/engine/face-detector";
import type { CropArea } from "@/lib/engine/smart-crop";
import type { Area } from "react-easy-crop";

interface EditorMainProps {
  step: EditorStep;
  setStep: (step: EditorStep) => void;
  uploadedImageUrl: string | null;
  croppedImageUrl: string | null;
  previewSrc: string | null;
  faceResult: FaceDetectionResult | null;
  cropArea: CropArea | null;
  cropTransform: CropTransform | null;
  imageSize: { width: number; height: number } | null;
  detectionError: string | null;
  selectedFormat: PhotoFormat;
  isBgRemoved: boolean;
  bgProcessing: boolean;
  bgProgress: number;
  bgProgressMessage: string;
  handleImageLoaded: (file: File, url: string) => void;
  handleCropComplete: (
    area: Area,
    rotation?: number,
    cropTransform?: CropTransform | null,
  ) => void;
  handleStartOver: () => void;
}

export function EditorMain({
  step,
  setStep,
  uploadedImageUrl,
  croppedImageUrl,
  previewSrc,
  faceResult,
  cropArea,
  cropTransform,
  imageSize,
  detectionError,
  selectedFormat,
  isBgRemoved,
  bgProcessing,
  bgProgress,
  bgProgressMessage,
  handleImageLoaded,
  handleCropComplete,
  handleStartOver,
}: EditorMainProps) {
  if (!uploadedImageUrl) {
    return <UploadZone onImageLoaded={handleImageLoaded} />;
  }

  return (
    <div className="space-y-4">
      {step === "cropping" && cropArea ? (
        <CropEditor
          imageSrc={uploadedImageUrl}
          initialCropArea={cropArea}
          initialCropTransform={cropTransform}
          aspectRatio={selectedFormat.aspectRatio}
          onCropComplete={handleCropComplete}
          onCancel={() => setStep("upload")}
        />
      ) : (
        <div className="space-y-4">
          <PreviewBox
            step={step}
            previewSrc={previewSrc}
            croppedImageUrl={croppedImageUrl}
            faceResult={faceResult}
            cropArea={cropArea}
            imageSize={imageSize}
            bgProcessing={bgProcessing}
            bgProgress={bgProgress}
            bgProgressMessage={bgProgressMessage}
          />

          {/* Result Alerts */}
          {detectionError && (
            <div className="p-4 rounded-xl border border-error/20 bg-error/5 flex gap-3 text-error text-sm">
              <AlertCircle className="h-5 w-5 shrink-0" />
              <p>{detectionError}</p>
            </div>
          )}

          {/* Face detected — show auto & manual adjust buttons on the right */}
          {faceResult && !croppedImageUrl && (
            <div className="px-4 py-3 rounded-xl border border-success/20 bg-success/5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div className="flex items-center gap-2 text-success min-w-0">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span className="font-medium text-sm truncate">
                  Face detected ({Math.round(faceResult.confidence * 100)}%)
                </span>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <Button
                  variant="default"
                  size="sm"
                  onClick={() => {
                    if (cropArea) {
                      handleCropComplete(
                        {
                          x: cropArea.x,
                          y: cropArea.y,
                          width: cropArea.width,
                          height: cropArea.height,
                        },
                        0,
                        null,
                      );
                    }
                  }}
                  icon={<CheckCircle2 className="h-4 w-4" />}
                >
                  Auto Crop
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setStep("cropping")}
                  icon={<CropIcon className="h-3.5 w-3.5" />}
                >
                  Manual Adjust
                </Button>
              </div>
            </div>
          )}

          {/* Crop applied */}
          {croppedImageUrl && !bgProcessing && (
            <div className="px-4 py-3 rounded-xl border border-primary/20 bg-primary/5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div className="flex items-center gap-2 text-primary min-w-0">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span className="font-medium text-sm truncate">
                  {isBgRemoved
                    ? "Background removed & replaced"
                    : `Cropped to ${selectedFormat.widthPx}×${selectedFormat.heightPx}px`}
                </span>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setStep("cropping")}
                  icon={<CropIcon className="h-3.5 w-3.5" />}
                >
                  Adjust Crop
                </Button>
              </div>
            </div>
          )}
        </div>
      )}

      <Button
        variant="ghost"
        size="sm"
        onClick={handleStartOver}
        icon={<ArrowLeft className="h-4 w-4" />}
      >
        Upload different photo
      </Button>
    </div>
  );
}
