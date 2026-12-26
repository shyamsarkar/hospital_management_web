import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { LoadingState } from "@/components/LoadingState";
import { ErrorState } from "@/components/ErrorState";
import { EmptyState } from "@/components/EmptyState";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { ProtectedRoute } from "@/components/ProtectedRoute";
import { MockDataBanner } from "@/components/MockDataBanner";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { AuthContext } from "@/app/providers/AuthProvider";
import { createTestAuthValue } from "./testUtils";

function ThrowingChild(): never {
  throw new Error("Simulated render crash");
}

describe("Reusable UI state components", () => {
  it("renders accessible LoadingState", () => {
    render(<LoadingState message="Fetching organization metadata..." />);

    const status = screen.getByRole("status");
    expect(status).toHaveAttribute("aria-busy", "true");
    expect(screen.getByText("Fetching organization metadata...")).toBeInTheDocument();
  });

  it("renders ErrorState with optional retry action and reference ID", async () => {
    const onRetry = vi.fn();
    const user = userEvent.setup();

    render(
      <ErrorState
        title="Connection failed"
        message="Unable to contact server."
        requestId="req-123"
        onRetry={onRetry}
      />,
    );

    expect(screen.getByRole("alert")).toBeInTheDocument();
    expect(screen.getByText("Reference ID: req-123")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Try again" }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });

  it("renders EmptyState with action callback", async () => {
    const onAction = vi.fn();
    const user = userEvent.setup();

    render(
      <EmptyState
        title="No devices found"
        description="Registered desktop devices will appear here."
        actionLabel="Refresh"
        onAction={onAction}
      />,
    );

    expect(screen.getByText("No devices found")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Refresh" }));
    expect(onAction).toHaveBeenCalledTimes(1);
  });

  it("catches render errors inside ErrorBoundary without exposing stack traces", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});

    render(
      <ErrorBoundary>
        <ThrowingChild />
      </ErrorBoundary>,
    );

    expect(screen.getByRole("alert")).toBeInTheDocument();
    expect(screen.getByText("Unexpected interface error")).toBeInTheDocument();
    expect(screen.queryByText(/Simulated render crash/)).not.toBeInTheDocument();
    spy.mockRestore();
  });

  it("renders ProtectedRoute children when authenticated and redirects when unauthenticated", () => {
    const { rerender } = render(
      <AuthContext.Provider value={createTestAuthValue()}>
        <MemoryRouter initialEntries={["/devices"]}>
          <Routes>
            <Route path="/login" element={<div>Login screen</div>} />
            <Route
              path="/devices"
              element={
                <ProtectedRoute routeLabel="Devices" requiredPermission="devices.read">
                  <div>Module content</div>
                </ProtectedRoute>
              }
            />
          </Routes>
        </MemoryRouter>
      </AuthContext.Provider>,
    );

    expect(screen.getByText("Module content")).toBeInTheDocument();

    rerender(
      <AuthContext.Provider
        value={createTestAuthValue({ status: "unauthenticated", identity: null, hospitals: [] })}
      >
        <MemoryRouter initialEntries={["/devices"]}>
          <Routes>
            <Route path="/login" element={<div>Login screen</div>} />
            <Route
              path="/devices"
              element={
                <ProtectedRoute routeLabel="Devices" requiredPermission="devices.read">
                  <div>Module content</div>
                </ProtectedRoute>
              }
            />
          </Routes>
        </MemoryRouter>
      </AuthContext.Provider>,
    );

    expect(screen.getByText("Login screen")).toBeInTheDocument();
    expect(screen.queryByText("Module content")).not.toBeInTheDocument();
  });

  it("renders explicit MockDataBanner warning", () => {
    render(<MockDataBanner />);
    expect(screen.getByText("Synthetic Fixture Data (Not Live)")).toBeInTheDocument();
  });
});
