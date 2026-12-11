import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { LiveRegion } from "./LiveRegion";

afterEach(() => { cleanup(); vi.useRealTimers(); });

describe("LiveRegion", () => {
  it("speaks at most one message per interval and only the latest of those that arrived early", () => {
    vi.useFakeTimers();
    const { rerender } = render(<LiveRegion message="Reading" intervalMs={3000} />);
    const region = screen.getByRole("status");
    expect(region.textContent).toBe("Reading");
    rerender(<LiveRegion message="Checking 1" intervalMs={3000} />);
    rerender(<LiveRegion message="Checking 2" intervalMs={3000} />);
    expect(region.textContent).toBe("Reading");
    act(() => { vi.advanceTimersByTime(3000); });
    expect(region.textContent).toBe("Checking 2");
  });
});
