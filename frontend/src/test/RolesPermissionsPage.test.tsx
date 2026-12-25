import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { RolesPermissionsPage } from "@/pages/RolesPermissionsPage";
import { renderWithProviders } from "./testUtils";

describe("Roles & Permissions module UI (illustrative preview)", () => {
  it("renders roles list, grouped permission catalogue, and protects system roles", async () => {
    const user = userEvent.setup();
    renderWithProviders(<RolesPermissionsPage />, { initialEntries: ["/roles-permissions"] });

    expect(screen.getByText("Illustrative Permission Catalogue")).toBeInTheDocument();
    expect(screen.getByText("Tenant Admin (Sample)")).toBeInTheDocument();
    expect(
      screen.queryByRole("button", { name: "Edit Tenant Admin (Sample)" }),
    ).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "View Tenant Admin (Sample)" }));
    const dialog = screen.getByRole("dialog", { name: "Tenant Admin (Sample)" });
    expect(within(dialog).getByText(/cannot be edited here/i)).toBeInTheDocument();
    expect(within(dialog).queryByRole("button", { name: "Edit role" })).not.toBeInTheDocument();
  });

  it("filters roles by type and creates a custom role with selected permissions", async () => {
    const user = userEvent.setup();
    renderWithProviders(<RolesPermissionsPage />, { initialEntries: ["/roles-permissions"] });

    await user.click(screen.getByLabelText("Role type"));
    await user.click(screen.getByRole("option", { name: "Custom" }));
    expect(screen.getByText("Staff Coordinator (Sample)")).toBeInTheDocument();
    expect(screen.queryByText("Tenant Admin (Sample)")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Create Role" }));
    const dialog = screen.getByRole("dialog", { name: "Create Custom Role" });

    await user.click(within(dialog).getByRole("button", { name: /create role/i }));
    expect(await within(dialog).findByText(/enter a role name/i)).toBeInTheDocument();

    await user.type(within(dialog).getByLabelText(/role name/i), "Ops Reviewer (Sample)");
    await user.type(
      within(dialog).getByLabelText(/description/i),
      "Reviews operational metadata only.",
    );
    await user.click(within(dialog).getByLabelText(/view registered devices/i));
    await user.click(within(dialog).getByRole("button", { name: /create role/i }));

    expect(await screen.findByText("Ops Reviewer (Sample)")).toBeInTheDocument();
  });
});
