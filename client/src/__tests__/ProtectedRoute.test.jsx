import { render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, it, expect, vi, beforeEach } from "vitest";
import ProtectedRoute from "../routes/ProtectedRoute";

const { mockDecode } = vi.hoisted(() => ({ mockDecode: vi.fn() }));

vi.mock("jwt-decode", () => ({ default: mockDecode }));

const renderRoute = (ui, initialEntries = ["/admin"]) =>
  render(<MemoryRouter initialEntries={initialEntries}>{ui}</MemoryRouter>);

describe("ProtectedRoute", () => {
  beforeEach(() => {
    localStorage.clear();
    mockDecode.mockReset();
  });

  it("redirects to /login when no token", () => {
    renderRoute(<ProtectedRoute allowedRoles={["admin"]}><p>Protected</p></ProtectedRoute>);
    expect(screen.queryByText("Protected")).not.toBeInTheDocument();
  });

  it("redirects to /login when token is expired", () => {
    localStorage.setItem("newsToken", "expired-token");
    mockDecode.mockReturnValue({ exp: Math.floor(Date.now() / 1000) - 3600, role: "admin" });
    renderRoute(<ProtectedRoute allowedRoles={["admin"]}><p>Protected</p></ProtectedRoute>);
    expect(screen.queryByText("Protected")).not.toBeInTheDocument();
    expect(localStorage.getItem("newsToken")).toBeNull();
  });

  it("redirects to / when role not in allowedRoles", () => {
    localStorage.setItem("newsToken", "valid-token");
    mockDecode.mockReturnValue({ role: "user" });
    renderRoute(<ProtectedRoute allowedRoles={["admin", "author"]}><p>Protected</p></ProtectedRoute>);
    expect(screen.queryByText("Protected")).not.toBeInTheDocument();
  });

  it("renders children when token is valid and role is allowed", () => {
    localStorage.setItem("newsToken", "valid-token");
    mockDecode.mockReturnValue({ role: "admin", exp: Math.floor(Date.now() / 1000) + 3600 });
    renderRoute(<ProtectedRoute allowedRoles={["admin"]}><p>Protected</p></ProtectedRoute>);
    expect(screen.getByText("Protected")).toBeInTheDocument();
  });

  it("stores role in localStorage", () => {
    localStorage.setItem("newsToken", "valid-token");
    mockDecode.mockReturnValue({ role: "author", exp: Math.floor(Date.now() / 1000) + 3600 });
    renderRoute(<ProtectedRoute allowedRoles={["author"]}><p>Protected</p></ProtectedRoute>);
    expect(localStorage.getItem("role")).toBe("author");
  });

  it("redirects to /login when token is malformed", () => {
    localStorage.setItem("newsToken", "bad-token");
    mockDecode.mockImplementation(() => { throw new Error("Invalid token"); });
    renderRoute(<ProtectedRoute allowedRoles={["admin"]}><p>Protected</p></ProtectedRoute>);
    expect(screen.queryByText("Protected")).not.toBeInTheDocument();
    expect(localStorage.getItem("newsToken")).toBeNull();
  });
});
