"use client";

import React, { useState, useCallback } from "react";
import Cropper from "react-easy-crop";
import type { Area, Point } from "react-easy-crop";
import type { CropArea } from "@/lib/engine/smart-crop";
import { Button } from "@/components/ui/Button";
import { RangeSlider } from "@/components/ui/RangeSlider";
import { RotateCcw, Check, ZoomIn, ZoomOut, Crop, X } from "lucide-react";

interface CropEditorProps {
  imageSrc: string;
  initialCropArea: CropArea;
  aspectRatio: number;
  onCropComplete: (croppedAreaPixels: Area) => void;
  onCancel: () => void;
}

export function CropEditor({
  imageSrc,
  initialCropArea,
  aspectRatio,
  onCropComplete,
  onCancel,
}: CropEditorProps) {
  const [crop, setCrop] = useState<Point>({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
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
      onCropComplete(croppedAreaPixels);
    }
  }, [croppedAreaPixels, onCropComplete]);

  const handleReset = useCallback(() => {
    setCrop({ x: 0, y: 0 });
    setZoom(1);
  }, []);

  const handleUseAutoCrop = useCallback(() => {
    onCropComplete(initialAreaPixels);
  }, [initialAreaPixels, onCropComplete]);

  return (
    <div className="space-y-4 animate-in fade-in slide-in-from-bottom-4 duration-500">
      {/* Crop Container */}
      <div className="relative h-100 w-full overflow-hidden rounded-2xl border border-border bg-black shadow-2xl">
        <Cropper
          image={imageSrc}
          crop={crop}
          zoom={zoom}
          aspect={aspectRatio}
          onCropChange={setCrop}
          onZoomChange={setZoom}
          onCropComplete={onCropChange}
          cropShape="rect"
          showGrid={true}
          minZoom={0.5}
          maxZoom={5}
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
        <div className="flex items-center gap-3">
          <ZoomOut className="h-4 w-4 text-muted" />
          <RangeSlider
            min={0.5}
            max={5}
            step={0.1}
            value={zoom}
            aria-label="Zoom"
            onChange={(e) => setZoom(Number(e.target.value))}
            className="flex-1"
          />
          <ZoomIn className="h-4 w-4 text-muted" />
          <span className="text-xs font-mono text-muted w-8 text-right">
            {zoom.toFixed(1)}x
          </span>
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
