import { render, screen } from "@testing-library/react";
import { describe, it, expect, vi } from "vitest";
import ErrorBoundary from "../components/ErrorBoundary";

const ThrowError = () => {
  throw new Error("Test error message");
};

describe("ErrorBoundary", () => {
  it("renders children when no error", () => {
    render(
      <ErrorBoundary>
        <p>Child content</p>
      </ErrorBoundary>
    );
    expect(screen.getByText("Child content")).toBeInTheDocument();
  });

  it("renders custom fallback when error and fallback prop", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    render(
      <ErrorBoundary fallback={<div>Custom fallback</div>}>
        <ThrowError />
      </ErrorBoundary>
    );
    expect(screen.getByText("Custom fallback")).toBeInTheDocument();
    vi.restoreAllMocks();
  });

  it("renders default error UI when error and no fallback", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    render(
      <ErrorBoundary>
        <ThrowError />
      </ErrorBoundary>
    );
    expect(screen.getByText("Something went wrong")).toBeInTheDocument();
    expect(screen.getByText("Refresh page")).toBeInTheDocument();
    expect(screen.getByText("Try again")).toBeInTheDocument();
    vi.restoreAllMocks();
  });

  it("shows error details when showDetails is true", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    render(
      <ErrorBoundary showDetails>
        <ThrowError />
      </ErrorBoundary>
    );
    expect(screen.getByText((content) => content.includes("Test error message"))).toBeInTheDocument();
    vi.restoreAllMocks();
  });

  it("displays custom message prop", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    render(
      <ErrorBoundary message="Custom error message">
        <ThrowError />
      </ErrorBoundary>
    );
    expect(screen.getByText("Custom error message")).toBeInTheDocument();
    vi.restoreAllMocks();
  });
});
