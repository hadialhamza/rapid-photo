import { useCallback, useRef, useEffect } from "react";
import { getFormatById } from "@/lib/constants/photo-formats";
import { detectFace, FaceDetectionError } from "@/lib/engine/face-detector";
import { calculateSmartCrop } from "@/lib/engine/smart-crop";
import { cropAndResizeToTarget } from "@/lib/engine/crop-utils";
import { refineEdges } from "@/lib/engine/edge-refiner";
import { replaceBackground } from "@/lib/engine/bg-replacer";
import {
  removeBackground,
  preloadBackgroundRemoval,
} from "@/lib/engine/bg-removal-client";
import { enhanceLighting } from "@/lib/engine/lighting-corrector";
import { applyNoisewareFilter } from "@/lib/engine/noiseware-filter";
import {
  DEFAULT_MANUAL_ADJUSTMENTS,
  decodeBlobToImageData,
  renderAdjustedBlob,
  type ManualAdjustments,
} from "@/lib/engine/manual-adjustments";
import type { Area } from "react-easy-crop";
import {
  useEditorStore,
  DEFAULT_BG_PROGRESS_MESSAGE,
  type CropTransform,
} from "@/store/editor-store";

function revokeIfUnused(
  urlToRevoke: string | null,
  urlsInUse: Array<string | null>
) {
  if (urlToRevoke && !urlsInUse.includes(urlToRevoke)) {
    URL.revokeObjectURL(urlToRevoke);
  }
}

function revokeDeferred(
  urlToRevoke: string | null,
  getUrlsInUse: () => Array<string | null>
) {
  if (!urlToRevoke) return;
  requestAnimationFrame(() => {
    revokeIfUnused(urlToRevoke, getUrlsInUse());
  });
}

async function predecodeImageUrl(url: string): Promise<void> {
  const img = new window.Image();
  img.src = url;
  if (typeof img.decode === "function") {
    await img.decode().catch(() => {});
  }
}

interface FilterPipelineOptions {
  baseForegroundBlob?: Blob | null;
  isBgRemoved?: boolean;
  bgColor?: string;
  isEnhanced?: boolean;
  isSmoothed?: boolean;
  manualAdjustments?: ManualAdjustments;
  reuseAutoCache?: boolean;
  updateUnenhanced?: boolean;
}

export function useEditorWorkspace(initialPresetId?: string) {
  const store = useEditorStore();
  const { setSelectedFormat } = store;
  const isMounted = useRef(false);
  const autoImageDataRef = useRef<ImageData | null>(null);
  const rafIdRef = useRef<number | null>(null);
  const isManualRunningRef = useRef(false);
  const pendingManualRef = useRef<ManualAdjustments | null>(null);
  const pipelineRunIdRef = useRef(0);

  useEffect(() => {
    if (initialPresetId) {
      const format = getFormatById(initialPresetId);
      if (format) setSelectedFormat(format);
    }
  }, [initialPresetId, setSelectedFormat]);

  useEffect(() => {
    isMounted.current = true;
    return () => {
      isMounted.current = false;
      if (rafIdRef.current !== null) {
        cancelAnimationFrame(rafIdRef.current);
      }
    };
  }, []);

  const clearPendingManualDebounce = useCallback(() => {
    pendingManualRef.current = null;
    if (rafIdRef.current !== null) {
      cancelAnimationFrame(rafIdRef.current);
      rafIdRef.current = null;
    }
  }, []);

  const runFilterPipeline = useCallback(
    async (options: FilterPipelineOptions = {}) => {
      const state = useEditorStore.getState();
      const isBgRemoved = options.isBgRemoved ?? state.isBgRemoved;
      const bgColor = options.bgColor ?? state.bgColor;
      const isEnhanced = options.isEnhanced ?? state.isEnhanced;
      const isSmoothed = options.isSmoothed ?? state.isSmoothed;
      const manualAdjustments =
        options.manualAdjustments ?? state.manualAdjustments;
      const reuseAutoCache = options.reuseAutoCache ?? false;
      const { widthPx, heightPx } = state.selectedFormat;

      const runId = ++pipelineRunIdRef.current;

      let rawForegroundBlob: Blob | null =
        options.baseForegroundBlob ??
        (isBgRemoved ? state.transparentBlob : null);

      if (!rawForegroundBlob) {
        if (!state.croppedImageUrl) return;
        const response = await fetch(state.croppedImageUrl);
        rawForegroundBlob = await response.blob();
      }

      const needsAutoWork =
        (isEnhanced || isSmoothed) &&
        (!reuseAutoCache || !autoImageDataRef.current);

      if (needsAutoWork) {
        store.setIsEnhancing(true);
      }

      try {
        // Optionally refresh the "before" comparison URL (unfiltered image on current bg)
        if (options.updateUnenhanced) {
          const basePreviewBlob = isBgRemoved
            ? await replaceBackground(rawForegroundBlob, bgColor, widthPx, heightPx)
            : rawForegroundBlob;
          const baseUrl = URL.createObjectURL(basePreviewBlob);
          await predecodeImageUrl(baseUrl);
          if (!isMounted.current || runId !== pipelineRunIdRef.current) {
            URL.revokeObjectURL(baseUrl);
            return;
          }
          const prevUnenhanced = useEditorStore.getState().unenhancedImageUrl;
          store.setUnenhancedImageUrl(baseUrl);
          revokeDeferred(prevUnenhanced, () => {
            const cur = useEditorStore.getState();
            return [cur.unenhancedImageUrl, cur.finalImageUrl, cur.croppedImageUrl, cur.uploadedImageUrl];
          });
        }

        // 1. Auto filters — decoded ONCE into ImageData cache so manual drags never re-decode PNG
        let sourceImageData: ImageData;
        if (reuseAutoCache && autoImageDataRef.current) {
          sourceImageData = autoImageDataRef.current;
        } else {
          let autoBlob = rawForegroundBlob;
          if (isEnhanced) {
            autoBlob = await enhanceLighting(autoBlob);
          }
          if (isSmoothed) {
            store.setIsSmoothing(true);
            autoBlob = await applyNoisewareFilter(autoBlob);
            store.setIsSmoothing(false);
          }
          const decoded = await decodeBlobToImageData(autoBlob);
          sourceImageData = decoded.imageData;
          autoImageDataRef.current = sourceImageData;
        }

        // 2. Single-pass manual adjustments + optional solid background composite (ONE PNG encode)
        const finalBlob = await renderAdjustedBlob(
          sourceImageData,
          manualAdjustments,
          isBgRemoved ? { bgColor, width: widthPx, height: heightPx } : undefined
        );

        if (!isMounted.current || runId !== pipelineRunIdRef.current) {
          return;
        }

        // 3. Pre-decode BEFORE swapping src, then revoke old URL on next animation frame (zero flash)
        const newUrl = URL.createObjectURL(finalBlob);
        await predecodeImageUrl(newUrl);

        if (!isMounted.current || runId !== pipelineRunIdRef.current) {
          URL.revokeObjectURL(newUrl);
          return;
        }

        const prevFinal = useEditorStore.getState().finalImageUrl;
        store.setFinalImageUrl(newUrl);
        revokeDeferred(prevFinal, () => {
          const cur = useEditorStore.getState();
          return [cur.finalImageUrl, cur.unenhancedImageUrl, cur.croppedImageUrl, cur.uploadedImageUrl];
        });
      } catch (err) {
        if (!isMounted.current || runId !== pipelineRunIdRef.current) {
          return;
        }
        console.error("Filter pipeline failed:", err);
        store.setDetectionError("Failed to apply filters. Showing original.");
        store.setIsSmoothing(false);
      } finally {
        if (needsAutoWork && isMounted.current) {
          store.setIsEnhancing(false);
        }
      }
    },
    [store]
  );

  const runFaceDetection = useCallback(
    async (objectUrl: string) => {
      store.setStep("detecting");
      store.setDetectionError(null);
      store.setFaceResult(null);
      store.setCropArea(null);
      store.setCropTransform(null);
      store.setCroppedImageUrl(null);

      try {
        const img = new window.Image();
        img.crossOrigin = "anonymous";

        await new Promise<void>((resolve, reject) => {
          img.onload = () => resolve();
          img.onerror = () => reject(new Error("Failed to load image"));
          img.src = objectUrl;
        });

        if (!isMounted.current) return;

        const size = { width: img.naturalWidth, height: img.naturalHeight };
        store.setImageSize(size);

        const result = await detectFace(img);
        store.setFaceResult(result);

        const crop = calculateSmartCrop(
          result,
          store.selectedFormat,
          size.width,
          size.height
        );
        store.setCropArea(crop);
        store.setStep("upload");
      } catch (err) {
        if (!isMounted.current) return;
        console.error("Detection failed:", err);
        if (err instanceof FaceDetectionError) {
          store.setDetectionError(err.message);
        } else {
          store.setDetectionError(
            "An unexpected error occurred during face detection."
          );
        }
        store.setStep("upload");
      }
    },
    [store]
  );

  const handleImageLoaded = useCallback(
    (_file: File, objectUrl: string) => {
      store.setUploadedImageUrl(objectUrl);
      runFaceDetection(objectUrl);
    },
    [runFaceDetection, store]
  );

  const handleCropComplete = useCallback(
    async (
      croppedAreaPixels: Area,
      rotation = 0,
      cropTransform: CropTransform | null = null
    ) => {
      if (!store.uploadedImageUrl) return;

      clearPendingManualDebounce();
      store.setStep("processing-crop");
      store.setDetectionError(null);

      try {
        const croppedBlob = await cropAndResizeToTarget(
          store.uploadedImageUrl,
          croppedAreaPixels,
          store.selectedFormat.widthPx,
          store.selectedFormat.heightPx,
          rotation
        );
        const url = URL.createObjectURL(croppedBlob);

        if (store.croppedImageUrl) URL.revokeObjectURL(store.croppedImageUrl);
        if (store.unenhancedImageUrl)
          URL.revokeObjectURL(store.unenhancedImageUrl);
        if (store.finalImageUrl) URL.revokeObjectURL(store.finalImageUrl);

        autoImageDataRef.current = null;
        store.setUnenhancedImageUrl(null);
        store.setFinalImageUrl(null);
        store.setTransparentBlob(null);
        store.setIsBgRemoved(false);
        store.setBgProgress(0, DEFAULT_BG_PROGRESS_MESSAGE);
        store.setIsEnhanced(false);
        store.setIsSmoothed(false);
        store.resetManualAdjustments();

        store.setCropTransform(cropTransform);
        store.setCroppedImageUrl(url);
        store.setStep("upload");

        // Warm up the @imgly model/session in the background while the user reviews the crop
        void preloadBackgroundRemoval();
      } catch (err) {
        console.error("Cropping failed:", err);
        store.setDetectionError("Failed to crop image. Please try again.");
        store.setStep("cropping");
      }
    },
    [clearPendingManualDebounce, store]
  );

  const handleRemoveBg = useCallback(async () => {
    if (!store.croppedImageUrl) return;

    clearPendingManualDebounce();
    store.setBgProcessing(true);
    store.setBgProgress(0, DEFAULT_BG_PROGRESS_MESSAGE);
    store.setDetectionError(null);

    try {
      const croppedResponse = await fetch(store.croppedImageUrl);
      const croppedBlob = await croppedResponse.blob();
      const transparentResult = await removeBackground(
        croppedBlob,
        ({ percent, message }) => {
          if (isMounted.current) {
            store.setBgProgress(percent, message);
          }
        }
      );

      if (!isMounted.current) return;

      store.setBgProgress(100, "Refining edges...");
      const refinedResult = await refineEdges(transparentResult);
      autoImageDataRef.current = null;
      store.setTransparentBlob(refinedResult);
      store.setIsBgRemoved(true);

      await runFilterPipeline({
        baseForegroundBlob: refinedResult,
        isBgRemoved: true,
        reuseAutoCache: false,
        updateUnenhanced: true,
      });
    } catch (err: unknown) {
      console.error("Background removal failed:", err);
      const message =
        err instanceof Error ? err.message : "Background removal failed.";
      store.setDetectionError(message);
    } finally {
      store.setBgProcessing(false);
      store.setBgProgress(0, DEFAULT_BG_PROGRESS_MESSAGE);
    }
  }, [clearPendingManualDebounce, runFilterPipeline, store]);

  const handleBgColorChange = useCallback(
    async (color: string) => {
      store.setBgColor(color);
      if (!store.transparentBlob) return;

      await runFilterPipeline({
        baseForegroundBlob: store.transparentBlob,
        isBgRemoved: true,
        bgColor: color,
        reuseAutoCache: true,
        updateUnenhanced: true,
      });
    },
    [runFilterPipeline, store]
  );

  const handleRestoreOriginal = useCallback(() => {
    clearPendingManualDebounce();
    autoImageDataRef.current = null;
    store.setIsBgRemoved(false);
    store.setTransparentBlob(null);
    store.setUnenhancedImageUrl(null);
    store.setFinalImageUrl(null);
    store.resetManualAdjustments();
  }, [clearPendingManualDebounce, store]);

  const handleToggleEnhance = useCallback(
    async (state: boolean) => {
      clearPendingManualDebounce();
      store.setIsEnhanced(state);
      store.setDetectionError(null);
      await runFilterPipeline({
        isEnhanced: state,
        reuseAutoCache: false,
      });
    },
    [clearPendingManualDebounce, runFilterPipeline, store]
  );

  const handleToggleSmooth = useCallback(
    async (state: boolean) => {
      clearPendingManualDebounce();
      store.setIsSmoothed(state);
      store.setDetectionError(null);
      await runFilterPipeline({
        isSmoothed: state,
        reuseAutoCache: false,
      });
    },
    [clearPendingManualDebounce, runFilterPipeline, store]
  );

  const flushManualPreview = useCallback(async () => {
    if (isManualRunningRef.current) return;
    isManualRunningRef.current = true;

    try {
      while (pendingManualRef.current && isMounted.current) {
        const nextAdjustments = pendingManualRef.current;
        pendingManualRef.current = null;
        await runFilterPipeline({
          manualAdjustments: nextAdjustments,
          reuseAutoCache: true,
        });
      }
    } finally {
      isManualRunningRef.current = false;
    }
  }, [runFilterPipeline]);

  const handleManualAdjustmentChange = useCallback(
    (key: keyof ManualAdjustments, value: number) => {
      store.setManualAdjustment(key, value);
      pendingManualRef.current = useEditorStore.getState().manualAdjustments;

      if (rafIdRef.current === null && !isManualRunningRef.current) {
        rafIdRef.current = requestAnimationFrame(() => {
          rafIdRef.current = null;
          flushManualPreview();
        });
      }
    },
    [flushManualPreview, store]
  );

  const handleResetManualAdjustments = useCallback(() => {
    clearPendingManualDebounce();
    store.resetManualAdjustments();
    void runFilterPipeline({
      manualAdjustments: { ...DEFAULT_MANUAL_ADJUSTMENTS },
      reuseAutoCache: true,
    });
  }, [clearPendingManualDebounce, runFilterPipeline, store]);

  const previewSrc =
    store.finalImageUrl || store.croppedImageUrl || store.uploadedImageUrl;

  return {
    ...store,
    previewSrc,
    handleImageLoaded,
    handleStartOver: () => {
      clearPendingManualDebounce();
      autoImageDataRef.current = null;
      store.resetEditor();
    },
    handleCropComplete,
    handleRemoveBg,
    handleBgColorChange,
    handleRestoreOriginal,
    handleToggleEnhance,
    handleToggleSmooth,
    handleManualAdjustmentChange,
    handleResetManualAdjustments,
  };
}
