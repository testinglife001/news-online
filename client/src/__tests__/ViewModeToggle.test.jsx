import { render, screen, fireEvent } from "@testing-library/react";
import { describe, it, expect, vi } from "vitest";
import ViewModeToggle from "../components/admin/ViewModeToggle";

describe("ViewModeToggle", () => {
  it("renders all three mode buttons", () => {
    render(<ViewModeToggle mode="table" setMode={() => {}} />);
    expect(screen.getByText("Table")).toBeInTheDocument();
    expect(screen.getByText("Grid")).toBeInTheDocument();
    expect(screen.getByText("List")).toBeInTheDocument();
  });

  it("highlights the active mode", () => {
    render(<ViewModeToggle mode="grid" setMode={() => {}} />);
    const gridBtn = screen.getByText("Grid").closest("button");
    expect(gridBtn.className).toContain("bg-slate-900");
  });

  it("calls setMode on click", () => {
    const setMode = vi.fn();
    render(<ViewModeToggle mode="table" setMode={setMode} />);
    fireEvent.click(screen.getByText("List"));
    expect(setMode).toHaveBeenCalledWith("list");
  });
});
