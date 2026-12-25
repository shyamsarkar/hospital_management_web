import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { UsersPage } from "@/pages/UsersPage";
import { renderWithProviders } from "./testUtils";

describe("Users module UI (synthetic preview)", () => {
  it("renders synthetic users and filters by hospital and status", async () => {
    const user = userEvent.setup();
    renderWithProviders(<UsersPage />, { initialEntries: ["/users"] });

    expect(screen.getByText("Synthetic Fixture Data (Not Live)")).toBeInTheDocument();
    expect(screen.getByText("Sample Admin User A")).toBeInTheDocument();
    expect(screen.getByText("Sample Coordinator B")).toBeInTheDocument();

    await user.click(screen.getByLabelText("Hospital"));
    await user.click(screen.getByRole("option", { name: "Synthetic Tenant Beta" }));
    expect(screen.getByText("Sample Coordinator B")).toBeInTheDocument();
    expect(screen.queryByText("Sample Admin User A")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Reset filters" }));
    await user.click(screen.getByLabelText("Status"));
    await user.click(screen.getByRole("option", { name: "Inactive" }));
    expect(screen.getByText("Sample Auditor C")).toBeInTheDocument();
    expect(screen.queryByText("Sample Admin User A")).not.toBeInTheDocument();
  });

  it("validates Add User form and adds a synthetic user in memory", async () => {
    const user = userEvent.setup();
    renderWithProviders(<UsersPage />, { initialEntries: ["/users"] });

    await user.click(screen.getByRole("button", { name: "Add User" }));
    const dialog = screen.getByRole("dialog", { name: "Add User" });

    await user.click(within(dialog).getByRole("button", { name: /create user/i }));
    expect(await within(dialog).findByText(/enter a display name/i)).toBeInTheDocument();

    await user.type(within(dialog).getByLabelText(/display name/i), "Sample User E");
    await user.type(within(dialog).getByLabelText(/email address/i), "sample-e@example.invalid");
    await user.click(within(dialog).getByRole("button", { name: /create user/i }));

    expect(await screen.findByText("Sample User E")).toBeInTheDocument();
  });

  it("opens user details and deactivates via confirmation dialog", async () => {
    const user = userEvent.setup();
    renderWithProviders(<UsersPage />, { initialEntries: ["/users"] });

    await user.click(screen.getByRole("button", { name: "Deactivate Sample Admin User A" }));
    const confirmDialog = screen.getByRole("dialog", { name: "Deactivate account?" });
    await user.click(within(confirmDialog).getByRole("button", { name: "Deactivate" }));

    expect(await screen.findByText(/Set "Sample Admin User A" to inactive/i)).toBeInTheDocument();
  });
});
