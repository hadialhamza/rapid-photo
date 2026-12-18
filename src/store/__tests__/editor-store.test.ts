import { describe, it, expect, vi, beforeEach } from "vitest";
import {
  useEditorStore,
  DEFAULT_BG_PROGRESS_MESSAGE,
} from "@/store/editor-store";

describe("useEditorStore background removal state", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    useEditorStore.setState({
      uploadedImageUrl: null,
      croppedImageUrl: null,
      unenhancedImageUrl: null,
      finalImageUrl: null,
      transparentBlob: null,
      isBgRemoved: false,
      bgProcessing: false,
      bgColor: "#FFFFFF",
      bgProgress: 0,
      bgProgressMessage: DEFAULT_BG_PROGRESS_MESSAGE,
      isEnhanced: false,
      isSmoothed: false,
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
        isBgRemoved: true,
        bgColor: "#3b82f6",
        bgProgress: 75,
        bgProgressMessage: "Removing background...",
        isEnhanced: true,
        isSmoothed: true,
      });

      useEditorStore.getState().resetEditor();

      const state = useEditorStore.getState();
      expect(state.uploadedImageUrl).toBeNull();
      expect(state.croppedImageUrl).toBeNull();
      expect(state.unenhancedImageUrl).toBeNull();
      expect(state.finalImageUrl).toBeNull();
      expect(state.transparentBlob).toBeNull();
      expect(state.isBgRemoved).toBe(false);
      expect(state.bgColor).toBe("#FFFFFF");
      expect(state.bgProgress).toBe(0);
      expect(state.bgProgressMessage).toBe(DEFAULT_BG_PROGRESS_MESSAGE);
      expect(state.isEnhanced).toBe(false);
      expect(state.isSmoothed).toBe(false);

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
});
