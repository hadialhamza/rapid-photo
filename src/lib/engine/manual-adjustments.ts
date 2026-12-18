export interface ManualAdjustments {
  brightness: number; // -50 to 50
  contrast: number;   // -50 to 50
  sharpness: number;  // 0 to 100
}

export const DEFAULT_MANUAL_ADJUSTMENTS: ManualAdjustments = {
  brightness: 0,
  contrast: 0,
  sharpness: 0,
};

export function hasManualAdjustments(adjustments: ManualAdjustments): boolean {
  return (
    adjustments.brightness !== 0 ||
    adjustments.contrast !== 0 ||
    adjustments.sharpness !== 0
  );
}

export function applyManualAdjustmentsToImageData(
  source: Uint8ClampedArray,
  width: number,
  height: number,
  adjustments: ManualAdjustments
): Uint8ClampedArray {
  const { brightness, contrast, sharpness } = adjustments;

  if (!hasManualAdjustments(adjustments)) {
    return new Uint8ClampedArray(source);
  }

  const tonal = new Uint8ClampedArray(source);
  const contrastFactor = (100 + contrast) / 100;

  // 1. Brightness & Contrast pass (skips fully transparent pixels)
  if (brightness !== 0 || contrast !== 0) {
    for (let i = 0; i < tonal.length; i += 4) {
      if (tonal[i + 3] === 0) continue;

      tonal[i] = (tonal[i] - 128) * contrastFactor + 128 + brightness;
      tonal[i + 1] = (tonal[i + 1] - 128) * contrastFactor + 128 + brightness;
      tonal[i + 2] = (tonal[i + 2] - 128) * contrastFactor + 128 + brightness;
    }
  }

  if (sharpness <= 0 || width < 3 || height < 3) {
    return tonal;
  }

  // 2. 3x3 sharpening pass using opaque neighbors only (avoids halos on cutout edges)
  const output = new Uint8ClampedArray(tonal);
  const strength = sharpness / 100;

  for (let y = 1; y < height - 1; y++) {
    for (let x = 1; x < width - 1; x++) {
      const idx = (y * width + x) * 4;
      if (tonal[idx + 3] === 0) continue;

      const top = ((y - 1) * width + x) * 4;
      const bottom = ((y + 1) * width + x) * 4;
      const left = (y * width + (x - 1)) * 4;
      const right = (y * width + (x + 1)) * 4;

      const topOpaque = tonal[top + 3] > 0;
      const bottomOpaque = tonal[bottom + 3] > 0;
      const leftOpaque = tonal[left + 3] > 0;
      const rightOpaque = tonal[right + 3] > 0;

      for (let c = 0; c < 3; c++) {
        const center = tonal[idx + c];
        const t = topOpaque ? tonal[top + c] : center;
        const b = bottomOpaque ? tonal[bottom + c] : center;
        const l = leftOpaque ? tonal[left + c] : center;
        const r = rightOpaque ? tonal[right + c] : center;

        const laplacian = 4 * center - (t + b + l + r);
        output[idx + c] = center + strength * laplacian;
      }
    }
  }

  return output;
}

export async function decodeBlobToImageData(
  imageBlob: Blob
): Promise<{ imageData: ImageData; width: number; height: number }> {
  const image = await loadBlobAsImage(imageBlob);
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");

  if (!ctx) {
    throw new Error("Failed to get canvas context");
  }

  canvas.width = image.width;
  canvas.height = image.height;
  ctx.drawImage(image, 0, 0);

  return {
    imageData: ctx.getImageData(0, 0, image.width, image.height),
    width: image.width,
    height: image.height,
  };
}

export async function renderAdjustedBlob(
  sourceImageData: ImageData,
  adjustments: ManualAdjustments,
  composite?: { bgColor: string; width: number; height: number }
): Promise<Blob> {
  const { width, height } = sourceImageData;

  const fgCanvas = document.createElement("canvas");
  const fgCtx = fgCanvas.getContext("2d");
  if (!fgCtx) {
    throw new Error("Failed to get canvas context for manual adjustments");
  }
  fgCanvas.width = width;
  fgCanvas.height = height;

  const adjustedPixels = applyManualAdjustmentsToImageData(
    sourceImageData.data,
    width,
    height,
    adjustments
  );
  const fgImageData = new ImageData(
    new Uint8ClampedArray(adjustedPixels),
    width,
    height
  );
  fgCtx.putImageData(fgImageData, 0, 0);

  let outCanvas = fgCanvas;
  if (composite) {
    const bgCanvas = document.createElement("canvas");
    const bgCtx = bgCanvas.getContext("2d");
    if (!bgCtx) {
      throw new Error("Failed to get canvas context for compositing");
    }
    bgCanvas.width = composite.width;
    bgCanvas.height = composite.height;
    bgCtx.fillStyle = composite.bgColor;
    bgCtx.fillRect(0, 0, composite.width, composite.height);
    bgCtx.drawImage(fgCanvas, 0, 0, composite.width, composite.height);
    outCanvas = bgCanvas;
  }

  return new Promise<Blob>((resolve, reject) => {
    outCanvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error("Failed to create rendered image blob"));
      },
      "image/png",
      1.0
    );
  });
}

export async function applyManualAdjustments(
  imageBlob: Blob,
  adjustments: ManualAdjustments
): Promise<Blob> {
  if (!hasManualAdjustments(adjustments)) {
    return imageBlob;
  }

  const { imageData } = await decodeBlobToImageData(imageBlob);
  return renderAdjustedBlob(imageData, adjustments);
}

function loadBlobAsImage(blob: Blob): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(blob);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(url);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Failed to load blob as image"));
    };
    img.src = url;
  });
}
