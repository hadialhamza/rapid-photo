import { describe, it, expect, vi, beforeEach } from "vitest";
import {
  useEditorStore,
  DEFAULT_BG_PROGRESS_MESSAGE,
} from "@/store/editor-store";
import { DEFAULT_MANUAL_ADJUSTMENTS } from "@/lib/engine/manual-adjustments";

describe("useEditorStore background removal state", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    useEditorStore.setState({
      uploadedImageUrl: null,
      croppedImageUrl: null,
      unenhancedImageUrl: null,
      finalImageUrl: null,
      transparentBlob: null,
      cropTransform: null,
      isBgRemoved: false,
      bgProcessing: false,
      bgColor: "#FFFFFF",
      bgProgress: 0,
      bgProgressMessage: DEFAULT_BG_PROGRESS_MESSAGE,
      isEnhanced: false,
      isSmoothed: false,
      manualAdjustments: { ...DEFAULT_MANUAL_ADJUSTMENTS },
    });
  });

  it("updates bgProgress and bgProgressMessage via setBgProgress", () => {
    const store = useEditorStore.getState();

    store.setBgProgress(42, "Downloading AI model...");
    expect(useEditorStore.getState().bgProgress).toBe(42);
    expect(useEditorStore.getState().bgProgressMessage).toBe(
      "Downloading AI model..."
    );

    // Keeps existing message when omitted
    store.setBgProgress(88);
    expect(useEditorStore.getState().bgProgress).toBe(88);
    expect(useEditorStore.getState().bgProgressMessage).toBe(
      "Downloading AI model..."
    );
  });

  it("resets background state and revokes object URLs in resetEditor", () => {
    const originalRevoke = URL.revokeObjectURL;
    const revokeMock = vi.fn();
    Object.defineProperty(URL, "revokeObjectURL", {
      value: revokeMock,
      writable: true,
      configurable: true,
    });

    try {
      useEditorStore.setState({
        uploadedImageUrl: "blob:uploaded",
        croppedImageUrl: "blob:cropped",
        unenhancedImageUrl: "blob:unenhanced",
        finalImageUrl: "blob:final",
        transparentBlob: new Blob(["png"], { type: "image/png" }),
        cropTransform: { crop: { x: 12, y: -8 }, zoom: 1.45, rotation: -3.2 },
        isBgRemoved: true,
        bgColor: "#3b82f6",
        bgProgress: 75,
        bgProgressMessage: "Removing background...",
        isEnhanced: true,
        isSmoothed: true,
        manualAdjustments: { brightness: 20, contrast: -10 },
      });

      useEditorStore.getState().resetEditor();

      const state = useEditorStore.getState();
      expect(state.uploadedImageUrl).toBeNull();
      expect(state.croppedImageUrl).toBeNull();
      expect(state.unenhancedImageUrl).toBeNull();
      expect(state.finalImageUrl).toBeNull();
      expect(state.transparentBlob).toBeNull();
      expect(state.cropTransform).toBeNull();
      expect(state.isBgRemoved).toBe(false);
      expect(state.bgColor).toBe("#FFFFFF");
      expect(state.bgProgress).toBe(0);
      expect(state.bgProgressMessage).toBe(DEFAULT_BG_PROGRESS_MESSAGE);
      expect(state.isEnhanced).toBe(false);
      expect(state.isSmoothed).toBe(false);
      expect(state.manualAdjustments).toEqual(DEFAULT_MANUAL_ADJUSTMENTS);

      expect(revokeMock).toHaveBeenCalledWith("blob:uploaded");
      expect(revokeMock).toHaveBeenCalledWith("blob:cropped");
      expect(revokeMock).toHaveBeenCalledWith("blob:unenhanced");
      expect(revokeMock).toHaveBeenCalledWith("blob:final");
    } finally {
      Object.defineProperty(URL, "revokeObjectURL", {
        value: originalRevoke,
        writable: true,
        configurable: true,
      });
    }
  });

  it("updates and resets manualAdjustments cleanly", () => {
    const store = useEditorStore.getState();

    store.setManualAdjustment("brightness", 25);
    store.setManualAdjustment("contrast", -15);

    expect(useEditorStore.getState().manualAdjustments).toEqual({
      brightness: 25,
      contrast: -15,
    });

    store.resetManualAdjustments();
    expect(useEditorStore.getState().manualAdjustments).toEqual(
      DEFAULT_MANUAL_ADJUSTMENTS
    );
  });

  it("persists and clears cropTransform", () => {
    const store = useEditorStore.getState();

    store.setCropTransform({ crop: { x: 10, y: -20 }, zoom: 1.35, rotation: 2.5 });
    expect(useEditorStore.getState().cropTransform).toEqual({
      crop: { x: 10, y: -20 },
      zoom: 1.35,
      rotation: 2.5,
    });

    store.setCropTransform(null);
    expect(useEditorStore.getState().cropTransform).toBeNull();
  });
});
