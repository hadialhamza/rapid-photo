import { create } from "zustand";
import { PhotoFormat, SUPPORTED_FORMATS } from "@/lib/constants/photo-formats";
import type { FaceDetectionResult } from "@/lib/engine/face-detector";
import type { CropArea } from "@/lib/engine/smart-crop";
import {
  DEFAULT_MANUAL_ADJUSTMENTS,
  type ManualAdjustments,
} from "@/lib/engine/manual-adjustments";

export type EditorStep =
  | "upload"
  | "detecting"
  | "cropping"
  | "processing-crop"
  | "removing-bg"
  | "preview"
  | "export";

export const DEFAULT_BG_PROGRESS_MESSAGE = "Initializing background removal...";

export interface CropTransform {
  crop: { x: number; y: number };
  zoom: number;
  rotation: number;
}

export const DEFAULT_CROP_TRANSFORM: CropTransform = {
  crop: { x: 0, y: 0 },
  zoom: 1,
  rotation: 0,
};

interface EditorState {
  // Selections
  selectedFormat: PhotoFormat;
  step: EditorStep;
  
  // Image URLs & Blobs
  uploadedImageUrl: string | null;
  croppedImageUrl: string | null;
  unenhancedImageUrl: string | null;
  finalImageUrl: string | null;
  transparentBlob: Blob | null;
  
  // Detection & Layout
  faceResult: FaceDetectionResult | null;
  cropArea: CropArea | null;
  cropTransform: CropTransform | null;
  imageSize: { width: number; height: number } | null;
  detectionError: string | null;
  
  // Background Removal
  isBgRemoved: boolean;
  bgProcessing: boolean;
  bgColor: string;
  bgProgress: number;
  bgProgressMessage: string;
  
  // Enhancements
  isEnhanced: boolean;
  isEnhancing: boolean;
  isSmoothed: boolean;
  isSmoothing: boolean;
  manualAdjustments: ManualAdjustments;

  // Actions
  setSelectedFormat: (format: PhotoFormat) => void;
  setStep: (step: EditorStep) => void;
  setUploadedImageUrl: (url: string | null) => void;
  setCroppedImageUrl: (url: string | null) => void;
  setUnenhancedImageUrl: (url: string | null) => void;
  setFinalImageUrl: (url: string | null) => void;
  setTransparentBlob: (blob: Blob | null) => void;
  setFaceResult: (result: FaceDetectionResult | null) => void;
  setCropArea: (area: CropArea | null) => void;
  setCropTransform: (transform: CropTransform | null) => void;
  setImageSize: (size: { width: number; height: number } | null) => void;
  setDetectionError: (error: string | null) => void;
  setIsBgRemoved: (isRemoved: boolean) => void;
  setBgProcessing: (isProcessing: boolean) => void;
  setBgColor: (color: string) => void;
  setBgProgress: (progress: number, message?: string) => void;
  setIsEnhanced: (isEnhanced: boolean) => void;
  setIsEnhancing: (isEnhancing: boolean) => void;
  setIsSmoothed: (isSmoothed: boolean) => void;
  setIsSmoothing: (isSmoothing: boolean) => void;
  setManualAdjustment: (key: keyof ManualAdjustments, value: number) => void;
  resetManualAdjustments: () => void;
  resetEditor: () => void;
}

export const useEditorStore = create<EditorState>((set, get) => ({
  selectedFormat: SUPPORTED_FORMATS[0],
  step: "upload",
  
  uploadedImageUrl: null,
  croppedImageUrl: null,
  unenhancedImageUrl: null,
  finalImageUrl: null,
  transparentBlob: null,
  
  faceResult: null,
  cropArea: null,
  cropTransform: null,
  imageSize: null,
  detectionError: null,
  
  isBgRemoved: false,
  bgProcessing: false,
  bgColor: "#FFFFFF",
  bgProgress: 0,
  bgProgressMessage: DEFAULT_BG_PROGRESS_MESSAGE,
  
  isEnhanced: false,
  isEnhancing: false,
  isSmoothed: false,
  isSmoothing: false,
  manualAdjustments: { ...DEFAULT_MANUAL_ADJUSTMENTS },

  setSelectedFormat: (format) => set({ selectedFormat: format }),
  setStep: (step) => set({ step }),
  setUploadedImageUrl: (url) => set({ uploadedImageUrl: url }),
  setCroppedImageUrl: (url) => set({ croppedImageUrl: url }),
  setUnenhancedImageUrl: (url) => set({ unenhancedImageUrl: url }),
  setFinalImageUrl: (url) => set({ finalImageUrl: url }),
  setTransparentBlob: (blob) => set({ transparentBlob: blob }),
  setFaceResult: (result) => set({ faceResult: result }),
  setCropArea: (area) => set({ cropArea: area }),
  setCropTransform: (transform) => set({ cropTransform: transform }),
  setImageSize: (size) => set({ imageSize: size }),
  setDetectionError: (error) => set({ detectionError: error }),
  setIsBgRemoved: (isRemoved) => set({ isBgRemoved: isRemoved }),
  setBgProcessing: (isProcessing) => set({ bgProcessing: isProcessing }),
  setBgColor: (color) => set({ bgColor: color }),
  setBgProgress: (progress, message) =>
    set((state) => ({
      bgProgress: progress,
      bgProgressMessage: message ?? state.bgProgressMessage,
    })),
  setIsEnhanced: (isEnhanced) => set({ isEnhanced }),
  setIsEnhancing: (isEnhancing) => set({ isEnhancing }),
  setIsSmoothed: (isSmoothed) => set({ isSmoothed }),
  setIsSmoothing: (isSmoothing) => set({ isSmoothing }),
  setManualAdjustment: (key, value) =>
    set((state) => ({
      manualAdjustments: { ...state.manualAdjustments, [key]: value },
    })),
  resetManualAdjustments: () =>
    set({ manualAdjustments: { ...DEFAULT_MANUAL_ADJUSTMENTS } }),

  resetEditor: () => {
    const { uploadedImageUrl, croppedImageUrl, unenhancedImageUrl, finalImageUrl } = get();
    
    if (uploadedImageUrl) URL.revokeObjectURL(uploadedImageUrl);
    if (croppedImageUrl) URL.revokeObjectURL(croppedImageUrl);
    if (unenhancedImageUrl) URL.revokeObjectURL(unenhancedImageUrl);
    if (finalImageUrl) URL.revokeObjectURL(finalImageUrl);

    set({
      step: "upload",
      uploadedImageUrl: null,
      croppedImageUrl: null,
      unenhancedImageUrl: null,
      finalImageUrl: null,
      transparentBlob: null,
      faceResult: null,
      cropArea: null,
      cropTransform: null,
      imageSize: null,
      detectionError: null,
      isBgRemoved: false,
      bgColor: "#FFFFFF",
      bgProgress: 0,
      bgProgressMessage: DEFAULT_BG_PROGRESS_MESSAGE,
      isEnhanced: false,
      isSmoothed: false,
      manualAdjustments: { ...DEFAULT_MANUAL_ADJUSTMENTS },
    });
  },
}));
