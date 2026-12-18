# Rapid Photo — Passport & Visa Photo Generator

<p align="center">
  <img src="public/logo/rp-logo2.png" alt="Rapid Photo Logo" width="240" />
</p>

![Rapid Photo Screenshot](https://res.cloudinary.com/djmfhatti/image/upload/v1777665354/rapid-photo-home_y56mrh.png)

<div align="center">

### [Live Demo](https://rapid-photo.vercel.app/) | [GitHub Repo](https://github.com/hadialhamza/rapid-photo) | [Architecture](docs/architecture.md) | [Features](docs/features.md)

[![Next.js](https://img.shields.io/badge/Next.js-16.2-black?style=for-the-badge&logo=next.js)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19.2-20232A?style=for-the-badge&logo=react)](https://react.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-4-38B2AC?style=for-the-badge&logo=tailwind-css)](https://tailwindcss.com/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?style=for-the-badge&logo=typescript)](https://www.typescriptlang.org/)
[![Vitest](https://img.shields.io/badge/Vitest-3-6E9F18?style=for-the-badge&logo=vitest)](https://vitest.dev/)

</div>

**Rapid Photo** is a modern web application for generating passport, visa, and stamp photos right in the browser. It combines client-side AI face detection and background removal with interactive cropping, studio enhancements, A4 print layout PDF generation, and 300 DPI JPEG export.

---

## Key Features

- **AI Face Detection & Alignment** — Client-side detection via `@mediapipe/tasks-vision` (`blaze_face_short_range`) with bounding box, eye-line overlay, confidence checks, and deterministic smart cropping.
- **Manual Crop, Zoom & Rotation** — Interactive `react-easy-crop` editor with aspect-ratio lock, zoom (`0.5×–5×`), fine rotation (`-45° to +45°`), and one-click *Use Auto Crop* / *Reset*.
- **Client-Side AI Background Removal** — Runs entirely in the browser using `@imgly/background-removal` (`isnet_fp16`, WebGPU preferred with WASM fallback, `proxyToWorker: true`) with background preloading, progress feedback, and Service Worker model caching.
- **Edge Refinement & Background Replacement** — 3×3 alpha-boundary smoothing and solid color presets (default format color + custom palette) with *Restore Original*.
- **Auto Enhancements & Manual Adjustments** — Toggleable lighting/contrast/saturation enhancement, edge-preserving Noiseware skin smoothing, and real-time Brightness/Contrast sliders backed by single-pass `ImageData` caching.
- **Supported Photo Formats** — Pre-configured presets for India Visa (`51 × 51 mm`), Bangladesh Passport (`40 × 50 mm`), and Bangladesh Stamp (`23 × 25 mm`).
- **300 DPI JPEG Export** — Review with a before/after comparison slider and export exact-dimension 300 DPI JPEG via `POST /api/export` (`sharp`).
- **A4 Print Layout PDF Cart** — Add multiple photos and copy counts to a persistent in-memory cart and generate a print-ready A4 PDF sheet with cutting borders using `jsPDF`.
- **Progressive Web App (PWA)** — Installable web app with manifest and a custom Service Worker (`public/sw.js`) providing app-shell caching and dedicated cache-first storage for `@imgly` AI model assets.

See [docs/features.md](docs/features.md) for the complete feature breakdown and [docs/architecture.md](docs/architecture.md) for system design details.

---

## Tech Stack

| Layer | Technologies |
| :--- | :--- |
| **Framework & UI** | Next.js `16.2.4` (App Router), React `19.2.4`, TypeScript `5`, Tailwind CSS `4`, `lucide-react`, `motion` |
| **State Management** | Zustand `5` (`useEditorStore`, `usePrintCartStore`) |
| **Client-Side AI** | `@mediapipe/tasks-vision`, `@imgly/background-removal` `1.7.0`, `onnxruntime-web` `1.21.0` |
| **Image & PDF Pipeline** | HTML5 Canvas 2D API, `react-easy-crop`, `jsPDF` `4` |
| **Server Export** | Next.js Route Handler (`POST /api/export`) + `sharp` `0.34.5` |
| **Testing & Quality** | Vitest `3`, Testing Library (`@testing-library/react`, `@testing-library/jest-dom`), ESLint `9` |

---

## Processing Pipeline

1. **Upload** — User drops/selects a JPEG, PNG, or WebP file (up to 15 MB) or picks a demo photo.
2. **Detect** — MediaPipe detects a single face and eye keypoints in the browser and computes the smart crop box.
3. **Crop** — User accepts *Auto Crop* or adjusts framing, zoom, and rotation inside `CropEditor`; output is resized to target pixels.
4. **Background Removal (Optional)** — `@imgly/background-removal` runs in a Web Worker (model cached by the Service Worker), followed by edge refinement and solid-color compositing.
5. **Enhancements (Optional)** — Auto Enhance, Smooth Skin (Noiseware surface blur), and real-time Brightness/Contrast adjustments run through the cached `ImageData` pipeline.
6. **Export or Print** — Download a 300 DPI JPEG via `POST /api/export` (`sharp`), or add copies to the Print Layout Cart to generate an A4 PDF (`jsPDF`).

---

## Getting Started

### Prerequisites

- **Node.js** 20+ recommended
- **npm** 10+

> **No external API keys are required.** Face detection and background removal run entirely in the browser. (On first background removal, the app downloads the `@imgly` model assets from `staticimgly.com` and caches them in the Service Worker.)

### Installation

```bash
git clone https://github.com/hadialhamza/rapid-photo.git
cd rapid-photo
npm install
```

### Scripts

| Command | Description |
| :--- | :--- |
| `npm run dev` | Start the Next.js development server |
| `npm run build` | Build the production application |
| `npm run start` | Start the production server |
| `npm run lint` | Run ESLint across the repository |
| `npm run test` | Run Vitest unit & component tests once |
| `npm run test:watch` | Run Vitest in watch mode |

---

## Project Structure

```text
rapid-photo/
├── docs/
│   ├── architecture.md       # System architecture & data flow
│   └── features.md           # Detailed implemented features
├── public/
│   ├── logo/                 # Brand logos
│   ├── resource/             # Static social icon SVGs
│   ├── icon-192x192.png      # PWA icons
│   ├── icon-512x512.png
│   └── sw.js                 # Service worker (app shell + AI model cache)
├── src/
│   ├── app/                  # Next.js App Router pages, layout, manifest & /api/export
│   ├── components/
│   │   ├── editor/           # Workspace, sidebars, cropper, adjustments & print cart
│   │   ├── home/             # Landing page sections
│   │   ├── layout/           # Navbar, Footer, PWA registration
│   │   └── ui/               # Reusable UI primitives
│   ├── lib/
│   │   ├── constants/        # Photo format presets & FAQ constants
│   │   └── engine/           # Face detection, crop, bg removal, filters, PDF & export
│   └── store/                # Zustand stores (editor & print cart)
├── next.config.ts            # Security & COOP/COEP headers, image config
├── vitest.config.ts          # Vitest configuration
└── package.json
```

---

## Documentation

- [Architecture Documentation](docs/architecture.md)
- [Features Documentation](docs/features.md)

---

## Author

**MD HADI AL HAMZA**
Full Stack Developer | Rangpur, Bangladesh
[Portfolio](https://hadialhamza.vercel.app) | [LinkedIn](https://www.linkedin.com/in/hadihamza) | [GitHub](https://github.com/hadialhamza)
