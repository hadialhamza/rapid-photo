# Architecture Documentation

This document describes the **currently implemented architecture** of **Rapid Photo** (`rapid-photo`).

---

## 1. High-Level Overview

Rapid Photo is a **hybrid client-first Next.js 16 (App Router)** web application. Almost all image processing and AI inference run directly in the browser (WebGPU/WASM + Canvas 2D), while a single lightweight serverless route (`POST /api/export`) handles final JPEG encoding and 300 DPI metadata injection using `sharp`.

```mermaid
flowchart TB
    subgraph Browser["Browser (Client-Side)"]
        UI["Next.js App Router UI<br/>(EditorWorkspace, Sidebars, FinalPreview)"]
        Hook["useEditorWorkspace Hook<br/>(Pipeline orchestration + rAF debounce)"]
        Store["Zustand Stores<br/>(useEditorStore, usePrintCartStore)"]
        MP["MediaPipe FaceDetector<br/>(@mediapipe/tasks-vision)"]
        BG["Background Removal<br/>(@imgly/background-removal + ONNX Runtime Web)"]
        Canvas["Canvas 2D Engine<br/>(crop, edge-refine, lighting, noiseware, manual adjust)"]
        PDF["jsPDF Generator<br/>(A4 print layout)"]
        SW["Service Worker (public/sw.js)<br/>(App shell + AI model cache)"]
    end

    subgraph Server["Next.js Server / Vercel"]
        SSR["App Router Pages & Layouts<br/>(Server Components)"]
        API["POST /api/export<br/>(sharp resize + 300 DPI JPEG)"]
    end

    subgraph CDN["External CDNs"]
        IMGLY_CDN["staticimgly.com<br/>(@imgly 1.7.0 model & WASM assets)"]
        MP_CDN["cdn.jsdelivr.net / storage.googleapis.com<br/>(MediaPipe WASM & model)"]
    end

    SSR --> UI
    UI --> Hook
    Hook --> Store
    Hook --> MP
    Hook --> BG
    Hook --> Canvas
    UI --> PDF
    UI -->|"POST multipart/form-data"| API
    BG -.->|"Cached via SW"| IMGLY_CDN
    MP --> MP_CDN
    SW -.-> IMGLY_CDN
```

---

## 2. Technology Stack & Versions

* **Framework:** Next.js `16.2.4` (App Router)
* **UI Library:** React `19.2.4`, TypeScript `5` (`strict: true`)
* **Styling:** Tailwind CSS `4` (via `@tailwindcss/postcss`), design tokens in `src/app/globals.css` (`@theme inline`)
* **Icons & Motion:** `lucide-react` `^1.11.0`, `motion` `^12.38.0`
* **State Management:** Zustand `^5.0.12`
* **Client-Side AI:**
  * `@mediapipe/tasks-vision` `^0.10.35` (face detection)
  * `@imgly/background-removal` `1.7.0` + `onnxruntime-web` `1.21.0` (background removal)
* **Client-Side Image & PDF:** HTML5 Canvas 2D API, `react-easy-crop` `^5.5.7`, `jspdf` `^4.2.1`
* **Server-Side Image Processing:** `sharp` `^0.34.5`
* **Testing:** Vitest `^3.2.7`, `jsdom`, `@testing-library/react`, `@testing-library/jest-dom`

---

## 3. Application Routing (App Router)

All routes live under `src/app/`:

| Route | File | Type | Purpose |
| :--- | :--- | :--- | :--- |
| `/` | `src/app/page.tsx` | Server | Landing page (Hero, Features, How It Works, Supported Formats, Before/After, CTA) |
| `/editor` | `src/app/editor/page.tsx` | Server (async `searchParams`) | Reads optional `?preset=<id>` and renders client `EditorWorkspace` |
| `/features` | `src/app/features/page.tsx` | Server | Detailed feature overview page |
| `/how-it-works` | `src/app/how-it-works/page.tsx` | Server | Step-by-step usage guide |
| `/formats` | `src/app/formats/page.tsx` | Server | Supported photo format specifications |
| `/contact` | `src/app/contact/page.tsx` | Server | Developer contact & links |
| `/privacy` | `src/app/privacy/page.tsx` | Server | Privacy policy |
| `/terms` | `src/app/terms/page.tsx` | Server | Terms of service |
| `/manifest.webmanifest` | `src/app/manifest.ts` | Metadata Route | PWA web app manifest |
| `POST /api/export` | `src/app/api/export/route.ts` | Route Handler | Resizes image to target px, sets 300 DPI metadata, returns JPEG |

Special App Router files: `layout.tsx`, `loading.tsx`, `error.tsx`, `not-found.tsx`, `editor/loading.tsx`, `favicon.ico`.

---

## 4. Directory Structure & Layer Responsibilities

```text
src/
├── app/                      # Routing, metadata, global styles, API route handler
├── components/
│   ├── editor/               # Interactive editor UI
│   │   ├── hooks/
│   │   │   └── useEditorWorkspace.ts  # Orchestrates detection, crop, bg removal & filter pipeline
│   │   ├── workspace/
│   │   │   ├── EditorMain.tsx         # Switches between UploadZone, CropEditor & PreviewBox
│   │   │   ├── PreviewBox.tsx         # Preview image + FaceOverlay + LoadingOverlay
│   │   │   └── LoadingOverlay.tsx     # Processing status & progress bar overlay
│   │   ├── BackgroundPicker.tsx       # Color preset picker & Restore Original
│   │   ├── CropEditor.tsx             # react-easy-crop wrapper with zoom & rotation controls
│   │   ├── EditorToolbar.tsx          # Format header & Start Over action
│   │   ├── EditorWorkspace.tsx        # 3-column editor layout + export view switch
│   │   ├── EnhanceToggle.tsx          # Auto Enhance switch
│   │   ├── FaceOverlay.tsx            # SVG bounding box, eye-line & crop mask
│   │   ├── FinalPreview.tsx           # Before/after CompareSlider, JPEG download & add-to-cart
│   │   ├── FormatSelector.tsx         # Photo format selector cards
│   │   ├── LeftSidebar.tsx            # Format selection & background removal controls
│   │   ├── ManualAdjustmentsPanel.tsx # Brightness & Contrast sliders
│   │   ├── NoisewareToggle.tsx        # Skin smoothing switch
│   │   ├── PrintLayoutCart.tsx        # Floating cart button & A4 PDF modal
│   │   ├── RightSidebar.tsx           # Auto/manual adjustments & Continue to Export
│   │   └── UploadZone.tsx             # Drag-and-drop uploader & demo portraits
│   ├── home/                 # Landing page sections
│   ├── layout/               # Navbar, Footer, PWARegistration
│   └── ui/                   # Shared UI primitives (Button, Card, RangeSlider, CompareSlider, etc.)
├── lib/
│   ├── constants/
│   │   ├── faq-data.ts       # FAQ content data
│   │   └── photo-formats.ts  # SUPPORTED_FORMATS registry & getFormatById()
│   ├── engine/               # Pure & browser-based processing modules
│   │   ├── bg-removal-client.ts  # @imgly/background-removal wrapper + preload()
│   │   ├── bg-replacer.ts        # Solid background Canvas compositing
│   │   ├── crop-utils.ts         # Rotation math & crop/resize Canvas pipeline
│   │   ├── edge-refiner.ts       # 3x3 alpha-edge smoothing
│   │   ├── export-client.ts      # POST /api/export fetch & browser download trigger
│   │   ├── face-detector.ts      # MediaPipe FaceDetector singleton
│   │   ├── lighting-corrector.ts # Luminance/contrast/saturation adjustment
│   │   ├── manual-adjustments.ts # Brightness/contrast ImageData transform & render
│   │   ├── noiseware-filter.ts   # Edge-preserving surface blur
│   │   ├── pdf-generator.ts      # jsPDF A4 layout generator & downloader
│   │   └── smart-crop.ts         # Deterministic face-to-crop geometry calculator
│   └── utils.ts              # cn() helper (clsx + tailwind-merge)
└── store/
    ├── editor-store.ts       # Editor workflow, URLs, AI/filter flags & manual adjustments
    └── print-cart-store.ts   # Print layout cart items (isolated ObjectURLs)
```

---

## 5. Editor Workflow & Processing Pipeline

The editor state machine is orchestrated by `useEditorWorkspace` (`src/components/editor/hooks/useEditorWorkspace.ts`) backed by `useEditorStore` (`src/store/editor-store.ts`).

### Editor Steps
`upload` → `detecting` → `upload` (with overlay) → `cropping` → `processing-crop` → `upload` (cropped preview) → `export`

### Filter & Preview Pipeline (`runFilterPipeline`)
To keep slider dragging smooth and eliminate visual flicker:
1. **Cancellation Guard:** Each invocation increments `pipelineRunIdRef`; stale async results are discarded and their ObjectURLs revoked.
2. **Auto-Filter Caching:** `enhanceLighting` and `applyNoisewareFilter` run only when toggled or when the base foreground changes. Their output is decoded once into `autoImageDataRef` (`ImageData`).
3. **Single-Pass Manual Render:** Brightness/contrast adjustments and optional background color compositing run in `renderAdjustedBlob()` using the cached `ImageData`, producing a single PNG encode per frame.
4. **rAF Debouncing:** Rapid slider updates queue into `pendingManualRef` and flush once per `requestAnimationFrame`.
5. **Pre-decode & Deferred Revoke:** New ObjectURLs are pre-decoded with `img.decode()` before swapping `finalImageUrl`, and old ObjectURLs are revoked on the next animation frame.

---

## 6. State Management (Zustand v5)

### `useEditorStore` (`src/store/editor-store.ts`)
* **Selections:** `selectedFormat`, `step`
* **Image URLs & Blobs:** `uploadedImageUrl`, `croppedImageUrl`, `unenhancedImageUrl`, `finalImageUrl`, `transparentBlob`
* **Detection & Crop:** `faceResult`, `cropArea`, `cropTransform` (`{ crop, zoom, rotation }`), `imageSize`, `detectionError`
* **Background Removal:** `isBgRemoved`, `bgProcessing`, `bgColor`, `bgProgress`, `bgProgressMessage`
* **Enhancements:** `isEnhanced`, `isEnhancing`, `isSmoothed`, `isSmoothing`, `manualAdjustments` (`{ brightness, contrast }`)
* **Cleanup:** `resetEditor()` revokes active ObjectURLs and restores default state.

### `usePrintCartStore` (`src/store/print-cart-store.ts`)
* Stores `items: CartItem[]` (`id`, `imageUrl`, `format`, `copies`).
* On `addItem`, it fetches the blob and creates a **dedicated ObjectURL** so resetting the editor never invalidates items already in the print cart.
* `removeItem` and `clearCart` revoke those dedicated ObjectURLs.

---

## 7. Next.js Configuration, Security & PWA

### Headers (`next.config.ts`)
* **Global (`/(.*)`):** `X-Content-Type-Options: nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy: strict-origin-when-cross-origin`.
* **Cross-Origin Isolation (`/editor`, `/editor/:path*`):** `Cross-Origin-Opener-Policy: same-origin` and `Cross-Origin-Embedder-Policy: credentialless` to enable multi-threaded WASM in the editor.
* **Service Worker (`/sw.js`):** `Cache-Control: no-cache, no-store, must-revalidate` and a scoped `Content-Security-Policy` allowing `'self'` and `https://staticimgly.com`.
* **`serverExternalPackages`:** `["@imgly/background-removal", "onnxruntime-web"]`.

### Service Worker (`public/sw.js`)
Registered by `src/components/layout/PWARegistration.tsx` on window load:
* **App Shell (`rapid-photo-v1`):** Pre-caches `/`, `/editor`, `/formats`, `/how-it-works` on install; serves **network-first** with cache fallback.
* **AI Models (`imgly-models-v1`):** Serves **cache-first** for GET requests to `https://staticimgly.com`, isolated from app-shell cache updates so deployments never evict large AI model weights. Outdated `@imgly` asset versions are pruned on activate.
* **Bypassed routes:** Non-GET requests, `/api/*`, `/_next/*`, and Next.js HMR endpoints.

---

## 8. Testing Strategy

Vitest (`vitest.config.ts`) runs in `jsdom` with `@/*` path aliasing covering `src/**/*.test.{ts,tsx}`:
* `src/lib/engine/__tests__/bg-removal-client.test.ts`
* `src/lib/engine/__tests__/crop-utils.test.ts`
* `src/lib/engine/__tests__/manual-adjustments.test.ts`
* `src/store/__tests__/editor-store.test.ts`
* `src/components/editor/workspace/__tests__/LoadingOverlay.test.tsx`
* `src/components/editor/__tests__/ManualAdjustmentsPanel.test.tsx`
