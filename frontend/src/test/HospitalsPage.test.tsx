import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { HospitalsPage } from "@/pages/HospitalsPage";
import { renderWithProviders } from "./testUtils";

describe("Hospitals module UI (synthetic preview)", () => {
  it("renders synthetic fixture banner and listing rows without storing data locally", () => {
    renderWithProviders(<HospitalsPage />, { initialEntries: ["/hospitals"] });

    expect(screen.getByText("Synthetic Fixture Data (Not Live)")).toBeInTheDocument();
    expect(screen.getByText("Synthetic Tenant Alpha")).toBeInTheDocument();
    expect(screen.getByText("Synthetic Tenant Gamma")).toBeInTheDocument();
    expect(window.localStorage.length).toBe(0);
    expect(window.sessionStorage.length).toBe(0);
  });

  it("filters hospitals by search query and status", async () => {
    const user = userEvent.setup();
    renderWithProviders(<HospitalsPage />, { initialEntries: ["/hospitals"] });

    await user.type(screen.getByLabelText("Search hospitals"), "Delta");
    expect(screen.getByText("Synthetic Tenant Delta")).toBeInTheDocument();
    expect(screen.queryByText("Synthetic Tenant Alpha")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Reset filters" }));
    await user.click(screen.getByLabelText("Status"));
    await user.click(screen.getByRole("option", { name: "Inactive" }));
    expect(screen.getByText("Synthetic Tenant Gamma")).toBeInTheDocument();
    expect(screen.queryByText("Synthetic Tenant Alpha")).not.toBeInTheDocument();
  });

  it("validates Add Hospital form and adds a record in memory", async () => {
    const user = userEvent.setup();
    renderWithProviders(<HospitalsPage />, { initialEntries: ["/hospitals"] });

    await user.click(screen.getByRole("button", { name: "Add Hospital" }));
    const dialog = screen.getByRole("dialog", { name: "Add Hospital" });

    await user.click(within(dialog).getByRole("button", { name: /create hospital/i }));
    expect(
      await within(dialog).findByText(/enter a hospital\/tenant display name/i),
    ).toBeInTheDocument();

    await user.type(
      within(dialog).getByLabelText(/hospital \/ tenant name/i),
      "Synthetic Tenant Epsilon",
    );
    await user.type(within(dialog).getByLabelText(/code/i), "DEMO-EPS");
    await user.type(within(dialog).getByLabelText(/region \/ location/i), "Sample Region Central");
    await user.type(within(dialog).getByLabelText(/contact email/i), "eps@example.invalid");
    await user.click(within(dialog).getByRole("button", { name: /create hospital/i }));

    expect(await screen.findByText("Synthetic Tenant Epsilon")).toBeInTheDocument();
    expect(window.localStorage.length).toBe(0);
  });

  it("opens detail dialog and toggles status via confirmation dialog", async () => {
    const user = userEvent.setup();
    renderWithProviders(<HospitalsPage />, { initialEntries: ["/hospitals"] });

    await user.click(screen.getByRole("button", { name: "View Synthetic Tenant Alpha" }));
    const detailDialog = screen.getByRole("dialog", { name: "Synthetic Tenant Alpha" });
    expect(within(detailDialog).getByText("DEMO-ALPHA")).toBeInTheDocument();

    await user.click(within(detailDialog).getByRole("button", { name: "Deactivate" }));
    const confirmDialog = screen.getByRole("dialog", { name: "Deactivate hospital?" });
    await user.click(within(confirmDialog).getByRole("button", { name: "Deactivate" }));

    expect(
      await screen.findByText(/Set "Synthetic Tenant Alpha" to inactive/i),
    ).toBeInTheDocument();
  });
});
