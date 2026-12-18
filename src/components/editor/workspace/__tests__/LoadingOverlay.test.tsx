import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { LoadingOverlay } from "@/components/editor/workspace/LoadingOverlay";

describe("LoadingOverlay", () => {
  it("renders message without progress bar when progress is omitted", () => {
    render(<LoadingOverlay message="Detecting face..." />);

    expect(screen.getByText("Detecting face...")).toBeInTheDocument();
    expect(screen.queryByRole("progressbar")).not.toBeInTheDocument();
  });

  it("hides progress bar when progress is 0", () => {
    render(<LoadingOverlay message="Initializing..." progress={0} />);

    expect(screen.getByText("Initializing...")).toBeInTheDocument();
    expect(screen.queryByRole("progressbar")).not.toBeInTheDocument();
  });

  it("renders progress bar and percentage when progress > 0", () => {
    render(
      <LoadingOverlay
        message="Downloading AI model..."
        progress={64.4}
        showPulse
      />
    );

    expect(screen.getByText("Downloading AI model...")).toBeInTheDocument();
    const progressBar = screen.getByRole("progressbar");
    expect(progressBar).toHaveAttribute("aria-valuenow", "64");
    expect(screen.getByText("64%")).toBeInTheDocument();
  });

  it("clamps progress values above 100", () => {
    render(<LoadingOverlay message="Finalizing..." progress={120} />);

    const progressBar = screen.getByRole("progressbar");
    expect(progressBar).toHaveAttribute("aria-valuenow", "100");
    expect(screen.getByText("100%")).toBeInTheDocument();
  });
});
