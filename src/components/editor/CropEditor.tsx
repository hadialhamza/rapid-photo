"use client";

import React, { useState, useCallback } from "react";
import Cropper from "react-easy-crop";
import type { Area, Point } from "react-easy-crop";
import type { CropArea } from "@/lib/engine/smart-crop";
import {
  DEFAULT_CROP_TRANSFORM,
  type CropTransform,
} from "@/store/editor-store";
import { Button } from "@/components/ui/Button";
import { RangeSlider } from "@/components/ui/RangeSlider";
import {
  RotateCcw,
  RotateCw,
  Check,
  ZoomIn,
  ZoomOut,
  Crop,
  X,
} from "lucide-react";

const MIN_ZOOM = 0.5;
const MAX_ZOOM = 5;
const ZOOM_SLIDER_STEP = 0.01;
const ZOOM_BUTTON_STEP = 0.05;

const MIN_ROTATION = -45;
const MAX_ROTATION = 45;
const ROTATION_SLIDER_STEP = 0.1;
const ROTATION_BUTTON_STEP = 0.5;

function clamp(value: number, min: number, max: number, decimals: number): number {
  const clamped = Math.min(max, Math.max(min, value));
  return Number(clamped.toFixed(decimals));
}

interface CropEditorProps {
  imageSrc: string;
  initialCropArea: CropArea;
  initialCropTransform?: CropTransform | null;
  aspectRatio: number;
  onCropComplete: (
    croppedAreaPixels: Area,
    rotation: number,
    cropTransform: CropTransform | null,
  ) => void;
  onCancel: () => void;
}

export function CropEditor({
  imageSrc,
  initialCropArea,
  initialCropTransform = null,
  aspectRatio,
  onCropComplete,
  onCancel,
}: CropEditorProps) {
  const [crop, setCrop] = useState<Point>(
    initialCropTransform?.crop ?? DEFAULT_CROP_TRANSFORM.crop,
  );
  const [zoom, setZoom] = useState(
    initialCropTransform?.zoom ?? DEFAULT_CROP_TRANSFORM.zoom,
  );
  const [rotation, setRotation] = useState(
    initialCropTransform?.rotation ?? DEFAULT_CROP_TRANSFORM.rotation,
  );
  const [croppedAreaPixels, setCroppedAreaPixels] = useState<Area | null>(null);

  // Track initial crop area for "Reset to Auto" feature
  const [initialAreaPixels] = useState<Area>({
    x: initialCropArea.x,
    y: initialCropArea.y,
    width: initialCropArea.width,
    height: initialCropArea.height,
  });

  const onCropChange = useCallback(
    (_croppedArea: Area, croppedAreaPx: Area) => {
      setCroppedAreaPixels(croppedAreaPx);
    },
    [],
  );

  const handleConfirm = useCallback(() => {
    if (croppedAreaPixels) {
      onCropComplete(croppedAreaPixels, rotation, {
        crop,
        zoom,
        rotation,
      });
    }
  }, [croppedAreaPixels, crop, zoom, rotation, onCropComplete]);

  const handleReset = useCallback(() => {
    setCrop({ ...DEFAULT_CROP_TRANSFORM.crop });
    setZoom(DEFAULT_CROP_TRANSFORM.zoom);
    setRotation(DEFAULT_CROP_TRANSFORM.rotation);
  }, []);

  const handleUseAutoCrop = useCallback(() => {
    onCropComplete(initialAreaPixels, 0, null);
  }, [initialAreaPixels, onCropComplete]);

  const adjustZoom = useCallback((delta: number) => {
    setZoom((prev) => clamp(prev + delta, MIN_ZOOM, MAX_ZOOM, 2));
  }, []);

  const adjustRotation = useCallback((delta: number) => {
    setRotation((prev) => clamp(prev + delta, MIN_ROTATION, MAX_ROTATION, 1));
  }, []);

  const formattedRotation = `${rotation > 0 ? "+" : ""}${rotation.toFixed(1)}°`;

  return (
    <div className="space-y-4 animate-in fade-in slide-in-from-bottom-4 duration-500">
      {/* Crop Container */}
      <div className="relative h-100 w-full overflow-hidden rounded-2xl border border-border bg-black shadow-2xl">
        <Cropper
          image={imageSrc}
          crop={crop}
          zoom={zoom}
          rotation={rotation}
          aspect={aspectRatio}
          onCropChange={setCrop}
          onZoomChange={setZoom}
          onRotationChange={setRotation}
          onCropComplete={onCropChange}
          cropShape="rect"
          showGrid={true}
          minZoom={MIN_ZOOM}
          maxZoom={MAX_ZOOM}
          zoomSpeed={0.3}
          style={{
            containerStyle: {
              backgroundColor: "#000",
            },
            cropAreaStyle: {
              border: "2px solid white",
              boxShadow: "0 0 0 9999px rgba(0, 0, 0, 0.7)",
            },
          }}
        />
      </div>

      {/* Controls */}
      <div className="space-y-3 bg-surface p-3 rounded-xl border border-border">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {/* Zoom Slider */}
          <div className="flex items-center gap-1.5 min-w-0">
            <Button
              type="button"
              variant="outline"
              size="icon-sm"
              aria-label="Zoom out"
              title="Zoom out"
              disabled={zoom <= MIN_ZOOM}
              onClick={() => adjustZoom(-ZOOM_BUTTON_STEP)}
              icon={<ZoomOut className="h-3.5 w-3.5" />}
            />
            <RangeSlider
              min={MIN_ZOOM}
              max={MAX_ZOOM}
              step={ZOOM_SLIDER_STEP}
              value={zoom}
              aria-label="Zoom"
              onChange={(e) => setZoom(Number(e.target.value))}
              className="flex-1 min-w-0"
            />
            <Button
              type="button"
              variant="outline"
              size="icon-sm"
              aria-label="Zoom in"
              title="Zoom in"
              disabled={zoom >= MAX_ZOOM}
              onClick={() => adjustZoom(ZOOM_BUTTON_STEP)}
              icon={<ZoomIn className="h-3.5 w-3.5" />}
            />
            <span className="text-xs font-mono tabular-nums text-muted w-11 shrink-0 text-right">
              {zoom.toFixed(2)}x
            </span>
          </div>

          {/* Rotation Slider */}
          <div className="flex items-center gap-1.5 min-w-0">
            <Button
              type="button"
              variant="outline"
              size="icon-sm"
              aria-label="Rotate left"
              title="Rotate left"
              disabled={rotation <= MIN_ROTATION}
              onClick={() => adjustRotation(-ROTATION_BUTTON_STEP)}
              icon={<RotateCcw className="h-3.5 w-3.5" />}
            />
            <RangeSlider
              min={MIN_ROTATION}
              max={MAX_ROTATION}
              step={ROTATION_SLIDER_STEP}
              value={rotation}
              aria-label="Rotation"
              onChange={(e) => setRotation(Number(e.target.value))}
              className="flex-1 min-w-0"
            />
            <Button
              type="button"
              variant="outline"
              size="icon-sm"
              aria-label="Rotate right"
              title="Rotate right"
              disabled={rotation >= MAX_ROTATION}
              onClick={() => adjustRotation(ROTATION_BUTTON_STEP)}
              icon={<RotateCw className="h-3.5 w-3.5" />}
            />
            <span className="text-xs font-mono tabular-nums text-muted w-11 shrink-0 text-right">
              {formattedRotation}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={handleReset}
              icon={<RotateCcw className="h-3.5 w-3.5" />}
            >
              Reset
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={handleUseAutoCrop}
              icon={<Crop className="h-3.5 w-3.5" />}
            >
              Use Auto Crop
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={onCancel}
              icon={<X className="h-3.5 w-3.5" />}
            >
              Cancel
            </Button>
          </div>

          <Button
            variant="default"
            size="sm"
            onClick={handleConfirm}
            disabled={!croppedAreaPixels}
            icon={<Check className="h-4 w-4" />}
          >
            Confirm Crop
          </Button>
        </div>
      </div>
    </div>
  );
}
