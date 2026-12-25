import { fireEvent, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { SynchronizationPage } from "@/pages/SynchronizationPage";
import { renderWithProviders } from "./testUtils";

describe("Synchronization module UI (synthetic preview)", () => {
  it("renders summary metrics and both telemetry tables from fixtures", () => {
    renderWithProviders(<SynchronizationPage />, { initialEntries: ["/synchronization"] });

    expect(screen.getByText("Synthetic Fixture Data (Not Live)")).toBeInTheDocument();

    const overall = screen.getByRole("region", { name: "Overall synchronization status" });
    expect(within(overall).getByText("Attention required")).toBeInTheDocument();
    const connected = screen.getByRole("region", { name: "Connected devices" });
    expect(within(connected).getByText("2")).toBeInTheDocument();
    const disconnected = screen.getByRole("region", { name: "Disconnected devices" });
    expect(within(disconnected).getByText("1")).toBeInTheDocument();
    const pending = screen.getByRole("region", { name: "Pending synchronization count" });
    expect(within(pending).getByText("2")).toBeInTheDocument();
    const failed = screen.getByRole("region", { name: "Failed synchronization count" });
    expect(within(failed).getByText("3")).toBeInTheDocument();

    const deviceTable = screen.getByRole("table", { name: "Device synchronization details" });
    expect(within(deviceTable).getByText("Sample Desk Station 01")).toBeInTheDocument();
    expect(
      screen.getByRole("table", { name: "Recent synchronization activity" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("table", { name: "Synchronization history" })).toBeInTheDocument();

    expect(window.localStorage.length).toBe(0);
    expect(window.sessionStorage.length).toBe(0);
  });

  it("filters synchronization history by failed status and resets", async () => {
    const user = userEvent.setup();
    renderWithProviders(<SynchronizationPage />, { initialEntries: ["/synchronization"] });

    await user.click(screen.getByLabelText("Status"));
    await user.click(screen.getByRole("option", { name: "Failed" }));

    expect(
      screen.getAllByText(/SYN-OP-010 Control-plane sequence acknowledgement/).length,
    ).toBeGreaterThan(0);
    expect(screen.queryByText(/SYN-OP-002 Membership directory refresh/)).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Reset filters" }));
    expect(
      screen.getAllByText(/SYN-OP-010 Control-plane sequence acknowledgement/).length,
    ).toBeGreaterThan(0);

    await user.click(screen.getByRole("button", { name: "Go to next page" }));
    expect(screen.getAllByText(/SYN-OP-002 Membership directory refresh/).length).toBeGreaterThan(
      0,
    );
  });

  it("opens the device and record detail dialogs without retry actions", async () => {
    const user = userEvent.setup();
    renderWithProviders(<SynchronizationPage />, { initialEntries: ["/synchronization"] });

    await user.click(
      screen.getByRole("button", { name: "View synchronization for Sample Desk Station 01" }),
    );
    const deviceDialog = screen.getByRole("dialog", { name: "Sample Desk Station 01" });
    expect(within(deviceDialog).getByText("Failed operations")).toBeInTheDocument();
    expect(within(deviceDialog).getByText(/portal retry is not implemented/i)).toBeInTheDocument();
    expect(within(deviceDialog).queryByRole("button", { name: /retry/i })).not.toBeInTheDocument();

    await user.click(within(deviceDialog).getByRole("button", { name: "Show in history" }));
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(screen.getAllByText(/SYN-OP-012 Device metadata check-in/).length).toBeGreaterThan(0);
    expect(screen.queryByText(/SYN-OP-006 Backup metadata verification/)).not.toBeInTheDocument();

    const historyTable = screen.getByRole("table", { name: "Synchronization history" });
    await user.click(
      within(historyTable).getByRole("button", {
        name: "View SYN-OP-012 Device metadata check-in",
      }),
    );
    const recordDialog = screen.getByRole("dialog", {
      name: "SYN-OP-012 Device metadata check-in",
    });
    expect(within(recordDialog).getByText("Retry status")).toBeInTheDocument();
    expect(
      within(recordDialog).getByText(/cannot be replayed from this portal/i),
    ).toBeInTheDocument();
  });

  it("renders loading, empty, and unavailable fixture preview states", async () => {
    const user = userEvent.setup();
    renderWithProviders(<SynchronizationPage />, { initialEntries: ["/synchronization"] });

    await user.click(screen.getByLabelText("Fixture preview"));
    await user.click(screen.getByRole("option", { name: "Loading" }));
    expect(screen.getByRole("status")).toHaveTextContent(/loading synchronization preview/i);

    await user.click(screen.getByLabelText("Fixture preview"));
    await user.click(screen.getByRole("option", { name: "Empty result" }));
    expect(screen.getByText("No synchronization telemetry in this preview")).toBeInTheDocument();

    await user.click(screen.getByLabelText("Fixture preview"));
    await user.click(screen.getByRole("option", { name: "Unavailable" }));
    expect(screen.getByRole("alert")).toHaveTextContent(
      /synchronization telemetry is unavailable/i,
    );
  });

  it("shows an explicit error state when the history date range is inverted", () => {
    renderWithProviders(<SynchronizationPage />, { initialEntries: ["/synchronization"] });

    fireEvent.change(screen.getByLabelText("From date"), { target: { value: "2026-12-31" } });
    fireEvent.change(screen.getByLabelText("To date"), { target: { value: "2026-12-01" } });

    expect(screen.getByRole("alert")).toHaveTextContent(/date range is invalid/i);
    expect(screen.getByText(/start date must be on or before the end date/i)).toBeInTheDocument();
  });
});
