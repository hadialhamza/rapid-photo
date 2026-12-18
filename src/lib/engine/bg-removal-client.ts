import type { Config } from "@imgly/background-removal";

export type BgRemovalProgressCallback = (progress: {
  percent: number;
  message: string;
}) => void;

const PROGRESS_LABELS: Record<string, string> = {
  "fetch:model": "Downloading AI model...",
  "fetch:wasm": "Loading image processor...",
  "compute:inference": "Removing background...",
};

// Shared base config so preload() and removeBackground() hit the exact same
// memoized ONNX InferenceSession key (JSON.stringify(config)) inside @imgly.
export const IMGLY_BASE_CONFIG: Omit<Config, "progress"> = {
  // Official default: 'isnet_fp16' (options: 'isnet', 'isnet_fp16', 'isnet_quint8')
  model: "isnet_fp16",
  // Prefer WebGPU when available; automatically falls back to CPU WASM otherwise.
  device: "gpu",
  // Offload inference to a Web Worker when WebGPU is active so the UI stays responsive.
  proxyToWorker: true,
  // Default publicPath automatically uses https://staticimgly.com/@imgly/background-removal-data/1.7.0/dist/
  output: {
    format: "image/png",
    quality: 1.0,
  },
};

export function formatProgressMessage(key: string): string {
  for (const [prefix, label] of Object.entries(PROGRESS_LABELS)) {
    if (key.startsWith(prefix)) return label;
  }
  if (key.startsWith("fetch:")) return "Preparing AI assets...";
  if (key.startsWith("compute:")) return "Processing image...";
  return "Removing background...";
}

/**
 * Warm up the @imgly/background-removal model & ONNX InferenceSession in the background.
 * Safe to call opportunistically; errors are swallowed so preloading never disrupts the UI.
 */
export async function preloadBackgroundRemoval(): Promise<void> {
  try {
    const { preload } = await import("@imgly/background-removal");
    await preload({ ...IMGLY_BASE_CONFIG });
  } catch (error) {
    console.warn("Background removal preload skipped:", error);
  }
}

/**
 * Remove the background from an image blob entirely on the client side
 * using @imgly/background-removal (WebGPU when available, WASM fallback).
 */
export async function removeBackground(
  imageBlob: Blob,
  onProgress?: BgRemovalProgressCallback
): Promise<Blob> {
  try {
    const { removeBackground: imglyRemoveBackground } = await import(
      "@imgly/background-removal"
    );

    const resultBlob = await imglyRemoveBackground(imageBlob, {
      ...IMGLY_BASE_CONFIG,
      progress: (key: string, current: number, total: number) => {
        if (!onProgress) return;
        const percent =
          total > 0 ? Math.min(100, Math.round((current / total) * 100)) : 0;
        onProgress({
          percent,
          message: formatProgressMessage(key),
        });
      },
    });

    return resultBlob;
  } catch (error) {
    console.error("Client-side background removal error:", error);
    const message =
      error instanceof Error
        ? error.message
        : "Background removal failed. Please try again.";
    throw new Error(message);
  }
}
