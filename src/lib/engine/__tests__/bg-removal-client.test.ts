import { describe, it, expect, vi, beforeEach } from "vitest";
import {
  removeBackground,
  preloadBackgroundRemoval,
  formatProgressMessage,
  IMGLY_BASE_CONFIG,
} from "@/lib/engine/bg-removal-client";

const mockImglyRemoveBackground = vi.fn();
const mockImglyPreload = vi.fn();

vi.mock("@imgly/background-removal", () => ({
  removeBackground: (...args: unknown[]) => mockImglyRemoveBackground(...args),
  preload: (...args: unknown[]) => mockImglyPreload(...args),
}));

describe("formatProgressMessage", () => {
  it("maps known @imgly progress keys to user-friendly messages", () => {
    expect(formatProgressMessage("fetch:model/isnet_fp16")).toBe(
      "Downloading AI model..."
    );
    expect(formatProgressMessage("fetch:wasm/ort-wasm")).toBe(
      "Loading image processor..."
    );
    expect(formatProgressMessage("compute:inference")).toBe(
      "Removing background..."
    );
  });

  it("falls back for other fetch/compute/unknown keys", () => {
    expect(formatProgressMessage("fetch:something")).toBe(
      "Preparing AI assets..."
    );
    expect(formatProgressMessage("compute:decode")).toBe("Processing image...");
    expect(formatProgressMessage("other")).toBe("Removing background...");
  });
});

describe("preloadBackgroundRemoval", () => {
  beforeEach(() => {
    mockImglyPreload.mockReset();
  });

  it("calls @imgly preload with the exact shared base config", async () => {
    mockImglyPreload.mockResolvedValueOnce(undefined);

    await preloadBackgroundRemoval();

    expect(mockImglyPreload).toHaveBeenCalledTimes(1);
    expect(mockImglyPreload).toHaveBeenCalledWith(IMGLY_BASE_CONFIG);
  });

  it("swallows preload errors so UI is never disrupted", async () => {
    const warnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});
    mockImglyPreload.mockRejectedValueOnce(new Error("offline"));

    await expect(preloadBackgroundRemoval()).resolves.toBeUndefined();
    expect(warnSpy).toHaveBeenCalled();
    warnSpy.mockRestore();
  });
});

describe("removeBackground", () => {
  beforeEach(() => {
    mockImglyRemoveBackground.mockReset();
  });

  it("returns the transparent PNG blob and passes GPU, worker, and cache config", async () => {
    const inputBlob = new Blob(["input"], { type: "image/png" });
    const outputBlob = new Blob(["output"], { type: "image/png" });
    mockImglyRemoveBackground.mockResolvedValueOnce(outputBlob);

    const result = await removeBackground(inputBlob);

    expect(result).toBe(outputBlob);
    expect(mockImglyRemoveBackground).toHaveBeenCalledTimes(1);
    expect(mockImglyRemoveBackground).toHaveBeenCalledWith(
      inputBlob,
      expect.objectContaining({
        model: "isnet_fp16",
        device: "gpu",
        proxyToWorker: true,
        output: { format: "image/png", quality: 1.0 },
        progress: expect.any(Function),
      })
    );
  });

  it("reports mapped progress percentages and clamps safely", async () => {
    const inputBlob = new Blob(["input"], { type: "image/png" });
    const outputBlob = new Blob(["output"], { type: "image/png" });
    const onProgress = vi.fn();

    mockImglyRemoveBackground.mockImplementationOnce(
      async (
        _blob: Blob,
        config: { progress: (key: string, current: number, total: number) => void }
      ) => {
        config.progress("fetch:model", 50, 100);
        config.progress("fetch:wasm", 0, 0);
        config.progress("compute:inference", 150, 100);
        return outputBlob;
      }
    );

    await removeBackground(inputBlob, onProgress);

    expect(onProgress).toHaveBeenNthCalledWith(1, {
      percent: 50,
      message: "Downloading AI model...",
    });
    expect(onProgress).toHaveBeenNthCalledWith(2, {
      percent: 0,
      message: "Loading image processor...",
    });
    expect(onProgress).toHaveBeenNthCalledWith(3, {
      percent: 100,
      message: "Removing background...",
    });
  });

  it("throws a clean Error when @imgly rejects with an Error", async () => {
    const inputBlob = new Blob(["input"], { type: "image/png" });
    const consoleSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    mockImglyRemoveBackground.mockRejectedValueOnce(new Error("WASM init failed"));

    await expect(removeBackground(inputBlob)).rejects.toThrow("WASM init failed");
    consoleSpy.mockRestore();
  });

  it("throws a fallback Error message for non-Error rejections", async () => {
    const inputBlob = new Blob(["input"], { type: "image/png" });
    const consoleSpy = vi.spyOn(console, "error").mockImplementation(() => {});
    mockImglyRemoveBackground.mockRejectedValueOnce("unknown failure");

    await expect(removeBackground(inputBlob)).rejects.toThrow(
      "Background removal failed. Please try again."
    );
    consoleSpy.mockRestore();
  });
});
