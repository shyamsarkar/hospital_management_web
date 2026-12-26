import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { AppRouteDefinitions } from "@/app/router/AppRouter";
import { createTestAuthValue, renderWithProviders } from "./testUtils";

describe("Application routing and navigation", () => {
  it("redirects root / to Dashboard and renders shell landmarks", () => {
    renderWithProviders(<AppRouteDefinitions />, { initialEntries: ["/"] });

    expect(screen.getByRole("heading", { level: 1, name: "Dashboard" })).toBeInTheDocument();
    expect(screen.getByRole("main")).toBeInTheDocument();
    expect(
      screen.getAllByRole("navigation", { name: "Primary navigation" }).length,
    ).toBeGreaterThan(0);
    expect(screen.getByText(/no live metrics available yet/i)).toBeInTheDocument();
  });

  it("navigates from the sidebar to organization module routes", async () => {
    const user = userEvent.setup();
    renderWithProviders(<AppRouteDefinitions />, { initialEntries: ["/dashboard"] });

    const navRegions = screen.getAllByRole("navigation", { name: "Primary navigation" });
    const nav = navRegions[0]!;

    const routeExpectations = [
      { link: "Hospitals", heading: "Hospitals" },
      { link: "Users", heading: "Users" },
      { link: "Roles & Permissions", heading: "Roles & Permissions" },
    ];

    for (const target of routeExpectations) {
      await user.click(within(nav).getByRole("link", { name: target.link }));
      expect(screen.getByRole("heading", { level: 1, name: target.heading })).toBeInTheDocument();
    }
  });

  it("navigates from the sidebar to operations and system module routes", async () => {
    const user = userEvent.setup();
    renderWithProviders(<AppRouteDefinitions />, { initialEntries: ["/dashboard"] });

    const navRegions = screen.getAllByRole("navigation", { name: "Primary navigation" });
    const nav = navRegions[0]!;

    const routeExpectations = [
      { link: "Devices", heading: "Devices" },
      { link: "Synchronization", heading: "Synchronization" },
      { link: "Reports", heading: "Reports" },
      { link: "Audit Logs", heading: "Audit Logs" },
      { link: "Settings", heading: "Settings" },
    ];

    for (const target of routeExpectations) {
      await user.click(within(nav).getByRole("link", { name: target.link }));
      expect(screen.getByRole("heading", { level: 1, name: target.heading })).toBeInTheDocument();
    }
  });

  it("renders breadcrumbs on module pages", () => {
    renderWithProviders(<AppRouteDefinitions />, { initialEntries: ["/devices"] });

    const breadcrumbs = screen.getByRole("navigation", { name: "Breadcrumb" });
    expect(within(breadcrumbs).getByText("Home")).toBeInTheDocument();
    expect(within(breadcrumbs).getByText("Devices")).toBeInTheDocument();
  });

  it("renders the Login form when unauthenticated without storing tokens", () => {
    renderWithProviders(<AppRouteDefinitions />, {
      initialEntries: ["/login"],
      authValue: createTestAuthValue({ status: "unauthenticated", identity: null, hospitals: [] }),
    });

    expect(screen.getByRole("heading", { level: 1, name: "Manage Hospital" })).toBeInTheDocument();
    expect(screen.getByLabelText(/email address/i)).toBeEnabled();
    expect(screen.getByLabelText(/password/i)).toBeEnabled();
    expect(screen.getByRole("button", { name: /^sign in$/i })).toBeEnabled();
    expect(window.localStorage.length).toBe(0);
    expect(window.sessionStorage.length).toBe(0);
  });

  it("renders NotFoundPage for unknown routes", () => {
    renderWithProviders(<AppRouteDefinitions />, { initialEntries: ["/unknown-route"] });

    expect(screen.getByRole("heading", { level: 1, name: "Page not found" })).toBeInTheDocument();
  });
});
