import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { AuditLogsPage } from "@/pages/AuditLogsPage";
import { renderWithProviders } from "./testUtils";

describe("Audit Logs module UI (synthetic preview)", () => {
  it("renders the synthetic banner, desktop-event notice, and audit rows", () => {
    renderWithProviders(<AuditLogsPage />, { initialEntries: ["/audit-logs"] });

    expect(screen.getByText("Synthetic Fixture Data (Not Live)")).toBeInTheDocument();
    expect(screen.getByText(/desktop-originated audit events are not listed/i)).toBeInTheDocument();

    const table = screen.getByRole("table", { name: "Audit events" });
    expect(within(table).getAllByText("Sample Auditor C").length).toBeGreaterThan(0);
    expect(within(table).getAllByText("session.sign_in").length).toBeGreaterThan(0);

    expect(window.localStorage.length).toBe(0);
    expect(window.sessionStorage.length).toBe(0);
  });

  it("filters audit events by search query and denied result, then resets", async () => {
    const user = userEvent.setup();
    renderWithProviders(<AuditLogsPage />, { initialEntries: ["/audit-logs"] });

    await user.type(screen.getByLabelText("Search audit logs"), "custom-role");
    expect(screen.getAllByText("role.updated").length).toBe(1);
    expect(screen.queryByText("session.sign_in")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Reset filters" }));
    expect(screen.getAllByText("session.sign_in").length).toBeGreaterThan(0);

    await user.click(screen.getByLabelText("Result"));
    await user.click(screen.getByRole("option", { name: "Denied" }));

    expect(screen.getAllByText("Denied").length).toBeGreaterThanOrEqual(3);
    expect(screen.getAllByText("Sample Auditor C").length).toBe(2);
    expect(
      screen.queryByText(/portal sign-in succeeded for the admin sample/i),
    ).not.toBeInTheDocument();
  });

  it("surfaces the explicit desktop-events-unavailable state", async () => {
    const user = userEvent.setup();
    renderWithProviders(<AuditLogsPage />, { initialEntries: ["/audit-logs"] });

    await user.click(screen.getByLabelText("Event source"));
    await user.click(screen.getByRole("option", { name: "Desktop-originated (not available)" }));

    expect(screen.getByText("Desktop audit events are not available")).toBeInTheDocument();
    expect(screen.queryByRole("table", { name: "Audit events" })).not.toBeInTheDocument();
  });

  it("renders loading, empty, and unavailable fixture preview states", async () => {
    const user = userEvent.setup();
    renderWithProviders(<AuditLogsPage />, { initialEntries: ["/audit-logs"] });

    await user.click(screen.getByLabelText("Fixture preview"));
    await user.click(screen.getByRole("option", { name: "Loading" }));
    expect(screen.getByRole("status")).toHaveTextContent(/loading audit preview/i);

    await user.click(screen.getByLabelText("Fixture preview"));
    await user.click(screen.getByRole("option", { name: "Empty result" }));
    expect(screen.getByText("No audit events in this preview")).toBeInTheDocument();

    await user.click(screen.getByLabelText("Fixture preview"));
    await user.click(screen.getByRole("option", { name: "Unavailable" }));
    expect(screen.getByText("Audit logs are unavailable")).toBeInTheDocument();
    expect(screen.getByText(/no events were fetched from rails/i)).toBeInTheDocument();
  });

  it("opens the read-only detail dialog for a synthetic audit event", async () => {
    const user = userEvent.setup();
    renderWithProviders(<AuditLogsPage />, { initialEntries: ["/audit-logs"] });

    await user.click(screen.getByText("Sample Auditor C"));

    const dialog = screen.getByRole("dialog", { name: "role.updated" });
    expect(within(dialog).getByText("syn-req-2010")).toBeInTheDocument();
    expect(within(dialog).getByText(/cannot be edited or deleted/i)).toBeInTheDocument();
    expect(within(dialog).queryByRole("button", { name: /delete/i })).not.toBeInTheDocument();
  });
});
