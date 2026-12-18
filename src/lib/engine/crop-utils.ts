export async function getCroppedImage(
  imageSrc: string,
  pixelCrop: { x: number; y: number; width: number; height: number },
): Promise<Blob> {
  const image = await loadImage(imageSrc);
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");

  if (!ctx) {
    throw new Error("Failed to get canvas context");
  }

  canvas.width = pixelCrop.width;
  canvas.height = pixelCrop.height;

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";

  ctx.drawImage(
    image,
    pixelCrop.x,
    pixelCrop.y,
    pixelCrop.width,
    pixelCrop.height,
    0,
    0,
    pixelCrop.width,
    pixelCrop.height,
  );

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) {
          resolve(blob);
        } else {
          reject(new Error("Failed to create cropped image blob"));
        }
      },
      "image/png",
      1.0,
    );
  });
}

export function getRadianAngle(degreeValue: number): number {
  return (degreeValue * Math.PI) / 180;
}

/**
 * Returns the bounding box dimensions of a rectangle after rotating it by `rotationDeg`.
 */
export function getRotatedSize(
  width: number,
  height: number,
  rotationDeg: number,
): { width: number; height: number } {
  const rotRad = getRadianAngle(rotationDeg);
  return {
    width:
      Math.abs(Math.cos(rotRad) * width) + Math.abs(Math.sin(rotRad) * height),
    height:
      Math.abs(Math.sin(rotRad) * width) + Math.abs(Math.cos(rotRad) * height),
  };
}

// Crop (with optional rotation) and then resize to exact target dimensions.
export async function cropAndResizeToTarget(
  imageSrc: string,
  pixelCrop: { x: number; y: number; width: number; height: number },
  targetWidth: number,
  targetHeight: number,
  rotation = 0,
): Promise<Blob> {
  const image = await loadImage(imageSrc);
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");

  if (!ctx) {
    throw new Error("Failed to get canvas context");
  }

  // Output canvas is exactly the target dimensions
  canvas.width = targetWidth;
  canvas.height = targetHeight;

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";

  if (rotation !== 0) {
    const { width: bBoxWidth, height: bBoxHeight } = getRotatedSize(
      image.naturalWidth,
      image.naturalHeight,
      rotation,
    );

    const rotatedCanvas = document.createElement("canvas");
    rotatedCanvas.width = Math.round(bBoxWidth);
    rotatedCanvas.height = Math.round(bBoxHeight);
    const rotatedCtx = rotatedCanvas.getContext("2d");

    if (!rotatedCtx) {
      throw new Error("Failed to get rotated canvas context");
    }

    rotatedCtx.imageSmoothingEnabled = true;
    rotatedCtx.imageSmoothingQuality = "high";
    rotatedCtx.translate(rotatedCanvas.width / 2, rotatedCanvas.height / 2);
    rotatedCtx.rotate(getRadianAngle(rotation));
    rotatedCtx.translate(-image.naturalWidth / 2, -image.naturalHeight / 2);
    rotatedCtx.drawImage(image, 0, 0);

    ctx.drawImage(
      rotatedCanvas,
      pixelCrop.x,
      pixelCrop.y,
      pixelCrop.width,
      pixelCrop.height,
      0,
      0,
      targetWidth,
      targetHeight,
    );
  } else {
    // Fast path when no rotation is applied
    ctx.drawImage(
      image,
      pixelCrop.x,
      pixelCrop.y,
      pixelCrop.width,
      pixelCrop.height,
      0,
      0,
      targetWidth,
      targetHeight,
    );
  }

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) {
          resolve(blob);
        } else {
          reject(new Error("Failed to create resized image blob"));
        }
      },
      "image/png",
      1.0,
    );
  });
}


/** Load an image from a URL into an HTMLImageElement. */
function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Failed to load image for cropping"));
    img.src = src;
  });
}


