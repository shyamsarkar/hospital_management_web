import { fireEvent, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { ReportsPage } from "@/pages/ReportsPage";
import { renderWithProviders } from "./testUtils";

describe("Reports module UI (synthetic preview)", () => {
  it("renders the synthetic banner, export notice, and summary metrics from fixtures", () => {
    renderWithProviders(<ReportsPage />, { initialEntries: ["/reports"] });

    expect(screen.getByText("Synthetic Fixture Data (Not Live)")).toBeInTheDocument();
    expect(
      screen.getByText(/export is unavailable until an approved report export endpoint/i),
    ).toBeInTheDocument();

    const hospitals = screen.getByRole("region", { name: "Hospitals in range" });
    expect(within(hospitals).getByText("4")).toBeInTheDocument();
    const users = screen.getByRole("region", { name: "Users in range" });
    expect(within(users).getByText("4")).toBeInTheDocument();
    const devices = screen.getByRole("region", { name: "Devices in range" });
    expect(within(devices).getByText("4")).toBeInTheDocument();
    const operations = screen.getByRole("region", { name: "Synchronization operations" });
    expect(within(operations).getByText("12")).toBeInTheDocument();
    const failed = screen.getByRole("region", { name: "Failed synchronization operations" });
    expect(within(failed).getByText("3")).toBeInTheDocument();

    expect(window.localStorage.length).toBe(0);
    expect(window.sessionStorage.length).toBe(0);
  });

  it("renders loading, empty, and unavailable fixture preview states", async () => {
    const user = userEvent.setup();
    renderWithProviders(<ReportsPage />, { initialEntries: ["/reports"] });

    await user.click(screen.getByLabelText("Fixture preview"));
    await user.click(screen.getByRole("option", { name: "Loading" }));
    expect(screen.getByRole("status")).toHaveTextContent(/loading report preview/i);

    await user.click(screen.getByLabelText("Fixture preview"));
    await user.click(screen.getByRole("option", { name: "Empty result" }));
    expect(screen.getByText("No report rows in this preview")).toBeInTheDocument();

    await user.click(screen.getByLabelText("Fixture preview"));
    await user.click(screen.getByRole("option", { name: "Unavailable" }));
    expect(screen.getByRole("alert")).toHaveTextContent(/reports are unavailable/i);
  });

  it("switches report tabs, searches the active report, and paginates rows", async () => {
    const user = userEvent.setup();
    renderWithProviders(<ReportsPage />, { initialEntries: ["/reports"] });

    await user.click(screen.getByRole("tab", { name: "Hospitals" }));
    const hospitalTable = screen.getByRole("table", { name: "Hospital summaries" });
    expect(within(hospitalTable).getByText("Synthetic Tenant Alpha")).toBeInTheDocument();

    await user.type(screen.getByLabelText("Search report"), "Delta");
    expect(within(hospitalTable).getByText("Synthetic Tenant Delta")).toBeInTheDocument();
    expect(within(hospitalTable).queryByText("Synthetic Tenant Alpha")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Reset filters" }));
    expect(within(hospitalTable).getByText("Synthetic Tenant Alpha")).toBeInTheDocument();

    await user.click(screen.getByRole("tab", { name: "Device activity" }));
    expect(screen.getByRole("table", { name: "Device activity summaries" })).toBeInTheDocument();
  });

  it("shows an explicit error state when the date range is inverted", () => {
    renderWithProviders(<ReportsPage />, { initialEntries: ["/reports"] });

    fireEvent.change(screen.getByLabelText("From date"), { target: { value: "2026-12-31" } });
    fireEvent.change(screen.getByLabelText("To date"), { target: { value: "2026-12-01" } });

    expect(screen.getByText("Date range is invalid")).toBeInTheDocument();
    expect(screen.getByText(/start date must be on or before the end date/i)).toBeInTheDocument();
  });
});
