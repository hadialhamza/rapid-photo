export interface ManualAdjustments {
  brightness: number; // -50 to 50
  contrast: number;   // -50 to 50
}

export const DEFAULT_MANUAL_ADJUSTMENTS: ManualAdjustments = {
  brightness: 0,
  contrast: 0,
};

export function hasManualAdjustments(adjustments: ManualAdjustments): boolean {
  return adjustments.brightness !== 0 || adjustments.contrast !== 0;
}

export function applyManualAdjustmentsToImageData(
  source: Uint8ClampedArray,
  _width: number,
  _height: number,
  adjustments: ManualAdjustments
): Uint8ClampedArray {
  const { brightness, contrast } = adjustments;
  const output = new Uint8ClampedArray(source);

  if (!hasManualAdjustments(adjustments)) {
    return output;
  }

  const contrastFactor = (100 + contrast) / 100;

  // Brightness & Contrast pass (skips fully transparent pixels)
  for (let i = 0; i < output.length; i += 4) {
    if (output[i + 3] === 0) continue;

    output[i] = (output[i] - 128) * contrastFactor + 128 + brightness;
    output[i + 1] = (output[i + 1] - 128) * contrastFactor + 128 + brightness;
    output[i + 2] = (output[i + 2] - 128) * contrastFactor + 128 + brightness;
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
