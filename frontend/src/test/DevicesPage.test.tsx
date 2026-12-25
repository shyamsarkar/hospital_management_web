import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { DevicesPage } from "@/pages/DevicesPage";
import { renderWithProviders } from "./testUtils";

describe("Devices module UI (synthetic preview)", () => {
  it("renders devices with hospital association, sync state, and filters cleanly", async () => {
    const user = userEvent.setup();
    renderWithProviders(<DevicesPage />, { initialEntries: ["/devices"] });

    expect(screen.getByText("Synthetic Fixture Data (Not Live)")).toBeInTheDocument();
    expect(screen.getByText("Sample Desk Station 01")).toBeInTheDocument();
    expect(screen.getByText("Lagging")).toBeInTheDocument();
    expect(screen.getByText("Conflict")).toBeInTheDocument();

    await user.click(screen.getByLabelText("Status"));
    await user.click(screen.getByRole("option", { name: "Revoked" }));
    expect(screen.getByText("Sample Desk Station 03")).toBeInTheDocument();
    expect(screen.queryByText("Sample Desk Station 01")).not.toBeInTheDocument();
  });

  it("opens device details and performs local preview revocation confirmation", async () => {
    const user = userEvent.setup();
    renderWithProviders(<DevicesPage />, { initialEntries: ["/devices"] });

    await user.click(screen.getByRole("button", { name: "View Sample Desk Station 01" }));
    const detailDialog = screen.getByRole("dialog", { name: "Sample Desk Station 01" });
    expect(within(detailDialog).getByText("Device epoch")).toBeInTheDocument();
    expect(within(detailDialog).getByText("Valid")).toBeInTheDocument();
    expect(
      within(detailDialog).getByText("Not in an offline grace window (synthetic label)."),
    ).toBeInTheDocument();

    await user.click(within(detailDialog).getByRole("button", { name: "Revoke (preview)" }));
    const confirmDialog = screen.getByRole("dialog", { name: "Revoke device (preview)?" });
    await user.click(within(confirmDialog).getByRole("button", { name: "Revoke (preview)" }));

    expect(
      await screen.findByText(/Marked "Sample Desk Station 01" as revoked/i),
    ).toBeInTheDocument();
  });
});
