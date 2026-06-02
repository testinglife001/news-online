import { render } from "@testing-library/react";
import { describe, it, expect } from "vitest";
import {
  Skeleton,
  TextSkeleton,
  CardSkeleton,
  TableSkeleton,
  DashboardSkeleton,
  FormSkeleton,
  SettingsSkeleton,
  NavCMSSkeleton,
} from "../components/ui/Skeleton";

describe("Skeleton components", () => {
  it("renders base Skeleton with default classes", () => {
    const { container } = render(<Skeleton />);
    const div = container.firstChild;
    expect(div.className).toContain("animate-pulse");
    expect(div.className).toContain("rounded");
    expect(div.className).toContain("bg-slate-200");
  });

  it("renders TextSkeleton with correct line count", () => {
    const { container } = render(<TextSkeleton lines={4} />);
    expect(container.querySelectorAll(".animate-pulse").length).toBe(4);
  });

  it("renders CardSkeleton", () => {
    const { container } = render(<CardSkeleton />);
    expect(container.querySelectorAll(".animate-pulse").length).toBeGreaterThan(0);
  });

  it("renders TableSkeleton with correct row/col count", () => {
    const { container } = render(<TableSkeleton rows={3} cols={5} />);
    expect(container.querySelectorAll(".animate-pulse").length).toBeGreaterThanOrEqual(3 * 5);
  });

  it("renders DashboardSkeleton", () => {
    const { container } = render(<DashboardSkeleton />);
    expect(container.querySelectorAll(".animate-pulse").length).toBeGreaterThan(0);
  });

  it("renders FormSkeleton with correct field count", () => {
    const { container } = render(<FormSkeleton fields={2} />);
    expect(container.querySelectorAll(".animate-pulse").length).toBeGreaterThanOrEqual(4);
  });

  it("renders SettingsSkeleton", () => {
    const { container } = render(<SettingsSkeleton />);
    expect(container.querySelectorAll(".animate-pulse").length).toBeGreaterThan(0);
  });

  it("renders NavCMSSkeleton", () => {
    const { container } = render(<NavCMSSkeleton />);
    expect(container.querySelectorAll(".animate-pulse").length).toBeGreaterThan(0);
  });

  it("applies custom className to Skeleton", () => {
    const { container } = render(<Skeleton className="custom-class" />);
    expect(container.firstChild.className).toContain("custom-class");
  });
});
