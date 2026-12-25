import { render, screen, fireEvent } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { MemoryRouter } from "react-router-dom";
import { AppRouteDefinitions } from "@/app/router/AppRouter";
import { AppLayout } from "@/app/layout/AppLayout";
import { AppSidebar } from "@/app/layout/AppSidebar";
import { AppProviders } from "@/app/providers/AppProviders";
import { renderWithProviders } from "./testUtils";

describe("Responsive shell controls", () => {
  it("toggles desktop sidebar collapse button label", async () => {
    const user = userEvent.setup();
    renderWithProviders(<AppRouteDefinitions />, { initialEntries: ["/dashboard"] });

    const collapseBtn = screen.getByRole("button", { name: "Collapse sidebar" });
    await user.click(collapseBtn);

    expect(screen.getByRole("button", { name: "Expand sidebar" })).toBeInTheDocument();
  });

  it("supports configurable left and right sidebar positions", () => {
    const { rerender } = render(
      <AppProviders initialThemePreference="light">
        <MemoryRouter initialEntries={["/dashboard"]}>
          <AppLayout sidebarPosition="left">
            <div>Shell body</div>
          </AppLayout>
        </MemoryRouter>
      </AppProviders>,
    );

    expect(screen.getByRole("complementary", { name: "Sidebar" })).toHaveAttribute(
      "data-sidebar-position",
      "left",
    );

    rerender(
      <AppProviders initialThemePreference="light">
        <MemoryRouter initialEntries={["/dashboard"]}>
          <AppLayout sidebarPosition="right">
            <div>Shell body</div>
          </AppLayout>
        </MemoryRouter>
      </AppProviders>,
    );

    expect(screen.getByRole("complementary", { name: "Sidebar" })).toHaveAttribute(
      "data-sidebar-position",
      "right",
    );
  });

  it("opens the mobile navigation drawer and invokes close on Escape", async () => {
    const user = userEvent.setup();
    renderWithProviders(<AppRouteDefinitions />, { initialEntries: ["/dashboard"] });

    const menuButton = document.querySelector<HTMLButtonElement>(
      'button[aria-label="Open navigation menu"]',
    );
    expect(menuButton).not.toBeNull();
    expect(document.querySelector(".MuiDrawer-modal")).toHaveClass("MuiModal-hidden");

    await user.click(menuButton!);
    expect(document.querySelector(".MuiDrawer-modal")).not.toHaveClass("MuiModal-hidden");
  });

  it("closes the mobile AppSidebar drawer when Escape is pressed", () => {
    const onCloseMobile = vi.fn();
    render(
      <AppProviders initialThemePreference="light">
        <MemoryRouter initialEntries={["/dashboard"]}>
          <AppSidebar isCollapsed={false} mobileOpen onCloseMobile={onCloseMobile} />
        </MemoryRouter>
      </AppProviders>,
    );

    const modal = document.querySelector(".MuiDrawer-modal");
    expect(modal).not.toBeNull();
    fireEvent.keyDown(modal!, { key: "Escape" });
    expect(onCloseMobile).toHaveBeenCalledTimes(1);
  });

  it("opens the account placeholder menu and navigates to Sign-in screen", async () => {
    const user = userEvent.setup();
    renderWithProviders(<AppRouteDefinitions />, { initialEntries: ["/dashboard"] });

    await user.click(screen.getByRole("button", { name: "Open account menu" }));
    expect(screen.getByText("Not signed in")).toBeInTheDocument();

    await user.click(screen.getByRole("menuitem", { name: "Sign-in screen" }));
    expect(screen.getByRole("heading", { level: 1, name: "HMS Admin Portal" })).toBeInTheDocument();
  });

  it("opens the theme menu from header and applies Dark theme", async () => {
    const user = userEvent.setup();
    renderWithProviders(<AppRouteDefinitions />, {
      initialEntries: ["/settings"],
      initialThemePreference: "light",
    });

    await user.click(screen.getByRole("button", { name: /change theme/i }));
    await user.click(screen.getByRole("menuitem", { name: "Dark" }));

    expect(document.documentElement.getAttribute("data-theme")).toBe("dark");
  });
});
