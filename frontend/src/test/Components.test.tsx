import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button, Stack } from "@mui/material";
import { DataTable, type DataTableColumn } from "@/components/DataTable";
import { SearchFilterBar } from "@/components/SearchFilterBar";
import { PaginationBar } from "@/components/PaginationBar";
import { ConfirmDialog } from "@/components/ConfirmDialog";
import { FormSelectField, FormTextField } from "@/components/FormFields";
import { StatusBadge } from "@/components/StatusBadge";
import { NotificationProvider, useNotification } from "@/app/providers/NotificationProvider";

interface SyntheticRow {
  id: string;
  label: string;
  status: "ready" | "pending";
}

const columns: readonly DataTableColumn<SyntheticRow>[] = [
  { id: "label", label: "Name", render: (row) => row.label },
  {
    id: "status",
    label: "Status",
    render: (row) => (
      <StatusBadge label={row.status} tone={row.status === "ready" ? "success" : "warning"} />
    ),
  },
];

const testSchema = z.object({
  title: z.string().min(3, "Enter at least 3 characters"),
  category: z.string().min(1, "Select a category"),
});

type TestFormValues = z.infer<typeof testSchema>;

function TestForm({ onSubmit }: { onSubmit: (values: TestFormValues) => void }) {
  const { control, handleSubmit } = useForm<TestFormValues>({
    resolver: zodResolver(testSchema),
    defaultValues: { title: "", category: "" },
  });

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate>
      <Stack spacing={2}>
        <FormTextField name="title" control={control} label="Title" />
        <FormSelectField
          name="category"
          control={control}
          label="Category"
          options={[
            { value: "ops", label: "Operations" },
            { value: "admin", label: "Administration" },
          ]}
        />
        <Button type="submit">Save</Button>
      </Stack>
    </form>
  );
}

function NotificationTrigger() {
  const { notify } = useNotification();
  return (
    <button type="button" onClick={() => notify("Preference updated", "success")}>
      Trigger notification
    </button>
  );
}

describe("Reusable UI components", () => {
  it("renders DataTable rows, handles row click, and renders loading/empty/error states", async () => {
    const user = userEvent.setup();
    const onRowClick = vi.fn();
    const rows: SyntheticRow[] = [
      { id: "syn-1", label: "Synthetic Item A", status: "ready" },
      { id: "syn-2", label: "Synthetic Item B", status: "pending" },
    ];

    const { rerender } = render(
      <DataTable
        ariaLabel="Synthetic records"
        columns={columns}
        rows={rows}
        getRowId={(r) => r.id}
        onRowClick={onRowClick}
      />,
    );

    expect(screen.getByRole("table", { name: "Synthetic records" })).toBeInTheDocument();
    await user.click(screen.getByText("Synthetic Item A"));
    expect(onRowClick).toHaveBeenCalledWith(rows[0]);

    rerender(
      <DataTable
        ariaLabel="Synthetic records"
        columns={columns}
        rows={[]}
        getRowId={(r) => r.id}
        loading
      />,
    );
    expect(screen.getByRole("status")).toBeInTheDocument();

    rerender(
      <DataTable
        ariaLabel="Synthetic records"
        columns={columns}
        rows={[]}
        getRowId={(r) => r.id}
        errorMessage="Unable to load synthetic rows."
      />,
    );
    expect(screen.getByRole("alert")).toBeInTheDocument();

    rerender(
      <DataTable
        ariaLabel="Synthetic records"
        columns={columns}
        rows={[]}
        getRowId={(r) => r.id}
        emptyTitle="Nothing yet"
      />,
    );
    expect(screen.getByText("Nothing yet")).toBeInTheDocument();
  });

  it("handles SearchFilterBar input, clear, and reset", async () => {
    const user = userEvent.setup();
    const onSearchChange = vi.fn();
    const onReset = vi.fn();

    render(<SearchFilterBar searchValue="abc" onSearchChange={onSearchChange} onReset={onReset} />);

    await user.click(screen.getByRole("button", { name: "Clear search" }));
    expect(onSearchChange).toHaveBeenCalledWith("");

    await user.click(screen.getByRole("button", { name: "Reset filters" }));
    expect(onReset).toHaveBeenCalledTimes(1);
  });

  it("maps PaginationBar controls to 1-indexed page numbers", async () => {
    const user = userEvent.setup();
    const onPageChange = vi.fn();
    const onPerPageChange = vi.fn();

    render(
      <PaginationBar
        page={1}
        perPage={10}
        totalCount={25}
        onPageChange={onPageChange}
        onPerPageChange={onPerPageChange}
      />,
    );

    await user.click(screen.getByRole("button", { name: "Go to next page" }));
    expect(onPageChange).toHaveBeenCalledWith(2);
  });

  it("handles ConfirmDialog confirm and cancel callbacks", async () => {
    const user = userEvent.setup();
    const onConfirm = vi.fn();
    const onCancel = vi.fn();

    render(
      <ConfirmDialog
        open
        title="Confirm action"
        description="Are you sure you want to proceed?"
        tone="danger"
        confirmLabel="Revoke"
        onConfirm={onConfirm}
        onCancel={onCancel}
      />,
    );

    expect(screen.getByRole("dialog", { name: "Confirm action" })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Cancel" }));
    expect(onCancel).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole("button", { name: "Revoke" }));
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  it("integrates FormTextField and FormSelectField with React Hook Form and Zod", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();

    render(<TestForm onSubmit={onSubmit} />);

    await user.click(screen.getByRole("button", { name: "Save" }));
    expect(await screen.findByText("Enter at least 3 characters")).toBeInTheDocument();
    expect(screen.getByText("Select a category")).toBeInTheDocument();
    expect(onSubmit).not.toHaveBeenCalled();

    await user.type(screen.getByLabelText("Title"), "Sample item");
    await user.click(screen.getByLabelText("Category"));
    await user.click(screen.getByRole("option", { name: "Operations" }));
    await user.click(screen.getByRole("button", { name: "Save" }));

    expect(onSubmit).toHaveBeenCalledWith(
      { title: "Sample item", category: "ops" },
      expect.anything(),
    );
  });

  it("displays snackbar notifications via NotificationProvider", async () => {
    const user = userEvent.setup();

    render(
      <NotificationProvider>
        <NotificationTrigger />
      </NotificationProvider>,
    );

    await user.click(screen.getByRole("button", { name: "Trigger notification" }));
    expect(await screen.findByText("Preference updated")).toBeInTheDocument();
  });
});
