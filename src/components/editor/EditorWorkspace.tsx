"use client";

import React from "react";
import { EditorToolbar } from "@/components/editor/EditorToolbar";
import { LeftSidebar } from "@/components/editor/LeftSidebar";
import { RightSidebar } from "@/components/editor/RightSidebar";
import { FinalPreview } from "@/components/editor/FinalPreview";
import { PrintLayoutCart } from "@/components/editor/PrintLayoutCart";
import { useEditorWorkspace } from "./hooks/useEditorWorkspace";
import { EditorMain } from "./workspace/EditorMain";

interface EditorWorkspaceProps {
  initialPresetId?: string;
}

export function EditorWorkspace({ initialPresetId }: EditorWorkspaceProps) {
  const {
    selectedFormat,
    setSelectedFormat,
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
    isBgRemoved,
    bgProcessing,
    bgColor,
    bgProgress,
    bgProgressMessage,
    isEnhanced,
    isEnhancing,
    isSmoothed,
    isSmoothing,
    manualAdjustments,
    handleImageLoaded,
    handleStartOver,
    handleCropComplete,
    handleRemoveBg,
    handleBgColorChange,
    handleRestoreOriginal,
    handleToggleEnhance,
    handleToggleSmooth,
    handleManualAdjustmentChange,
    handleResetManualAdjustments,
  } = useEditorWorkspace(initialPresetId);

  return (
    <>
      <PrintLayoutCart />
      <div className="min-h-[80vh] w-full bg-background">
        <div className="container mx-auto px-4 py-8">
          {!step.includes("export") && (
            <EditorToolbar
              selectedFormat={selectedFormat}
              showStartOver={!!uploadedImageUrl}
              onStartOver={handleStartOver}
            />
          )}

          {step === "export" && previewSrc && uploadedImageUrl ? (
            <FinalPreview
              originalImageUrl={croppedImageUrl || uploadedImageUrl}
              finalImageUrl={previewSrc}
              selectedFormat={selectedFormat}
              onBack={() => setStep("upload")}
              onStartOver={handleStartOver}
            />
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-[270px_minmax(0,1fr)_290px] xl:grid-cols-[300px_minmax(0,1fr)_320px] gap-6">
              {/* Left Column — Size & Background */}
              <div className="order-2 lg:order-1">
                <LeftSidebar
                  selectedFormat={selectedFormat}
                  onFormatSelect={setSelectedFormat}
                  croppedImageUrl={croppedImageUrl}
                  isBgRemoved={isBgRemoved}
                  bgProcessing={bgProcessing}
                  bgColor={bgColor}
                  onRemoveBg={handleRemoveBg}
                  onBgColorChange={handleBgColorChange}
                  onRestoreOriginal={handleRestoreOriginal}
                />
              </div>

              {/* Middle Column — Image Preview (widest) */}
              <div className="order-1 lg:order-2">
                <EditorMain
                  step={step}
                  setStep={setStep}
                  uploadedImageUrl={uploadedImageUrl}
                  croppedImageUrl={croppedImageUrl}
                  previewSrc={previewSrc}
                  faceResult={faceResult}
                  cropArea={cropArea}
                  cropTransform={cropTransform}
                  imageSize={imageSize}
                  detectionError={detectionError}
                  selectedFormat={selectedFormat}
                  isBgRemoved={isBgRemoved}
                  bgProcessing={bgProcessing}
                  bgProgress={bgProgress}
                  bgProgressMessage={bgProgressMessage}
                  handleImageLoaded={handleImageLoaded}
                  handleCropComplete={handleCropComplete}
                  handleStartOver={handleStartOver}
                />
              </div>

              {/* Right Column — Auto & Manual Adjustments + Export */}
              <div className="order-3 lg:order-3">
                <RightSidebar
                  croppedImageUrl={croppedImageUrl}
                  bgProcessing={bgProcessing}
                  isEnhanced={isEnhanced}
                  isEnhancing={isEnhancing}
                  onToggleEnhance={handleToggleEnhance}
                  isSmoothed={isSmoothed}
                  isSmoothing={isSmoothing}
                  onToggleSmooth={handleToggleSmooth}
                  manualAdjustments={manualAdjustments}
                  onManualAdjustmentChange={handleManualAdjustmentChange}
                  onResetManualAdjustments={handleResetManualAdjustments}
                  onContinueToExport={() => setStep("export")}
                />
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  );
}
