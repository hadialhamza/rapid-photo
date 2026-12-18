# Features Documentation

This document details all **currently implemented features** in **Rapid Photo**, including behavior, configuration, and the source modules powering each capability.

---

## 1. Photo Upload & Demo Portraits
* **Module:** `src/components/editor/UploadZone.tsx`
* **Capabilities:**
  * Drag-and-drop or click-to-browse file selection.
  * Accepts `image/jpeg`, `image/png`, and `image/webp`.
  * Client-side file size validation (**max 15 MB**).
  * Resets `<input type="file">` value after selection so the same file can be re-uploaded.
  * Includes 3 one-click demo portrait buttons (fetched from Unsplash at runtime) so users can test the workflow without uploading their own image.

---

## 2. Target Photo Formats
* **Module:** `src/lib/constants/photo-formats.ts`
* **Selector UI:** `src/components/editor/FormatSelector.tsx`
* **URL Preset Support:** Visiting `/editor?preset=<id>` pre-selects the matching format via `src/app/editor/page.tsx`.

| ID | Country | Type | Print Size (mm) | Print Size (in) | Digital Size (px) | DPI | Default BG | Head Ratio | Eye Line Ratio |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| `in-visa` | India | Visa | `51 × 51 mm` | `2.0 × 2.0 in` | `600 × 600 px` | 300 | `#FFFFFF` | `0.50` | `0.40` |
| `bd-passport` | Bangladesh | Passport | `40 × 50 mm` | `1.5 × 1.9 in` | `450 × 570 px` | 300 | `#FFFFFF` | `0.50` | `0.40` |
| `bd-stamp` | Bangladesh | Stamp | `23 × 25 mm` | `0.9 × 1.0 in` | `270 × 300 px` | 300 | `#FFFFFF` | `0.50` | `0.40` |

---

## 3. AI Face Detection & Smart Crop Calculation
* **Modules:**
  * `src/lib/engine/face-detector.ts`
  * `src/lib/engine/smart-crop.ts`
  * `src/components/editor/FaceOverlay.tsx`
* **How It Works:**
  * Runs `@mediapipe/tasks-vision` (`FaceDetector`, `blaze_face_short_range`, `runningMode: "IMAGE"`, `delegate: "GPU"`) directly in the browser.
  * Enforces single-face validation and returns typed `FaceDetectionError` codes:
    * `NO_FACE` — no face detected or missing bounding box
    * `MULTIPLE_FACES` — more than one face detected
    * `LOW_CONFIDENCE` — detection score below `0.6` (`MIN_CONFIDENCE`)
    * `INIT_FAILED` — MediaPipe initialization error
  * Uses eye keypoints (`keypoints[0]` right eye, `keypoints[1]` left eye) with bounding-box fallbacks.
  * `calculateSmartCrop()` expands the forehead-to-chin box by `HEAD_EXPANSION_FACTOR = 1.3`, sizes the crop using `format.headRatio` and `format.aspectRatio`, aligns the eye center at `format.eyeLineRatio`, centers horizontally, and clamps to image bounds.
  * `FaceOverlay` renders an SVG dimmed crop mask, dashed primary crop border, face bounding box, eye markers, horizontal eye-line, and confidence percentage on top of the preview.

---

## 4. Interactive Crop, Zoom & Rotation Editor
* **Modules:**
  * `src/components/editor/CropEditor.tsx`
  * `src/lib/engine/crop-utils.ts`
* **Capabilities:**
  * Aspect-ratio-locked cropping powered by `react-easy-crop` with rule-of-thirds grid overlay.
  * **Zoom:** `0.5×` to `5×` (slider step `0.01`, button step `0.05`).
  * **Rotation:** `-45°` to `+45°` (slider step `0.1°`, button step `0.5°`).
  * **Persistence:** Stores `cropTransform` (`{ crop, zoom, rotation }`) in `useEditorStore` so reopening *Adjust Crop* preserves the user's previous framing.
  * **Quick Actions:** *Reset*, *Use Auto Crop*, *Cancel*, and *Confirm Crop*.
  * **Resize Pipeline:** `cropAndResizeToTarget()` handles rotated bounding boxes (`getRotatedSize()`) and outputs a high-quality PNG blob resized to the exact `widthPx × heightPx` of the selected format.

---

## 5. Client-Side AI Background Removal & Replacement
* **Modules:**
  * `src/lib/engine/bg-removal-client.ts`
  * `src/lib/engine/edge-refiner.ts`
  * `src/lib/engine/bg-replacer.ts`
  * `src/components/editor/BackgroundPicker.tsx`
* **Capabilities:**
  * Dynamically imports `@imgly/background-removal` (`1.7.0`) and runs inference client-side using a shared `IMGLY_BASE_CONFIG`:
    * `model: "isnet_fp16"`
    * `device: "gpu"` (WebGPU preferred, WASM fallback)
    * `proxyToWorker: true` (runs off main thread when WebGPU is active)
    * `output: { format: "image/png", quality: 1.0 }`
  * **Background Preloading:** After crop confirmation, `preloadBackgroundRemoval()` warms up the model/session silently using the exact same config key so ONNX memoization hits on click.
  * **Progress Reporting:** Displays real-time percentage and stage labels (*Downloading AI model...*, *Loading image processor...*, *Removing background...*, *Refining edges...*) via `LoadingOverlay`.
  * **Edge Refinement:** Applies a 3×3 box blur **only** to boundary/semi-transparent alpha pixels, preserving crisp interior and exterior regions.
  * **Background Color Presets:** Format default color (badged `DEF`) plus White (`#FFFFFF`), Blue (`#3b82f6`), Red (`#ef4444`), Green (`#22c55e`), Black (`#000000`), and Light Grey (`#D3D3D3`).
  * **Restore Original:** Removes background cutout and resets manual adjustments back to the cropped image.

---

## 6. Auto Studio Enhancements
* **Auto Enhance (`src/lib/engine/lighting-corrector.ts`, `EnhanceToggle.tsx`):**
  * Computes perceptual luminance (`0.299R + 0.587G + 0.114B`) across opaque pixels.
  * Shifts brightness toward target luminance `~135`, applies mild contrast boost (`1.12×`), and boosts saturation (`1.15×`) to avoid washed-out skin tones.
* **Smooth Skin / Noiseware (`src/lib/engine/noiseware-filter.ts`, `NoisewareToggle.tsx`):**
  * Edge-preserving surface blur (`radius = 3`, color similarity `threshold = 35`) with linear falloff weighting, skipping fully transparent pixels.

---

## 7. Manual Adjustments (Real-Time)
* **Modules:**
  * `src/lib/engine/manual-adjustments.ts`
  * `src/components/editor/ManualAdjustmentsPanel.tsx`
* **Capabilities:**
  * **Brightness:** `-50` to `+50` (default `0`).
  * **Contrast:** `-50` to `+50` (default `0`).
  * **Reset:** Re-enabled only when at least one slider differs from `0`.
  * **Smooth Preview:** Uses cached `ImageData` from the auto-filter stage and `requestAnimationFrame` debouncing so slider drags never re-decode PNGs or re-run auto filters.

---

## 8. Review & 300 DPI JPEG Export
* **Modules:**
  * `src/components/editor/FinalPreview.tsx`
  * `src/components/ui/CompareSlider.tsx`
  * `src/lib/engine/export-client.ts`
  * `src/app/api/export/route.ts`
* **Capabilities:**
  * Interactive before/after drag comparison slider (`CompareSlider`) comparing original/cropped photo with the final processed image.
  * Format summary panel (type, country, print size, digital dimensions, 300 DPI, JPEG quality).
  * Sends the finalized image blob to `POST /api/export`, which resizes with `sharp`, embeds `density: 300`, encodes as high-quality JPEG (`quality: 100`), and triggers browser download as `passport-photo-<formatId>.jpg`.

---

## 9. Print Layout Cart & A4 PDF Generator
* **Modules:**
  * `src/store/print-cart-store.ts`
  * `src/components/editor/PrintLayoutCart.tsx`
  * `src/lib/engine/pdf-generator.ts`
* **Capabilities:**
  * Add any exported photo to the Print Layout Cart with `1–30` copies.
  * Each cart item stores its own isolated ObjectURL so editing a new photo or clicking *Start Over* does not break existing cart items.
  * Floating action button displays total photo count and opens a modal to adjust quantities, remove items, or download the A4 PDF.
  * `generatePrintLayoutPdf()` creates a portrait A4 document (`210 × 297 mm`, `3 mm` page margin and `3 mm` item spacing), automatically wraps rows and adds pages, draws light-gray cutting borders around each photo, and downloads `passport-print-layout.pdf`.

---

## 10. Progressive Web App (PWA)
* **Modules:**
  * `src/app/manifest.ts`
  * `src/components/layout/PWARegistration.tsx`
  * `public/sw.js`
* **Capabilities:**
  * Installable standalone manifest with `192×192` maskable and `512×512` icons.
  * Network-first caching for app pages with offline fallback.
  * Dedicated cache-first storage (`imgly-models-v1`) for `@imgly` AI model and WASM assets from `staticimgly.com`, preventing unnecessary re-downloads across visits and deployments.
