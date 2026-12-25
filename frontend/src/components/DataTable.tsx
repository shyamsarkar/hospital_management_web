import type { ReactNode } from "react";
import {
  Paper,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
} from "@mui/material";
import { LoadingState } from "./LoadingState";
import { ErrorState } from "./ErrorState";
import { EmptyState } from "./EmptyState";

export interface DataTableColumn<T> {
  id: string;
  label: string;
  align?: "left" | "center" | "right";
  minWidth?: number;
  render: (row: T) => ReactNode;
}

export interface DataTableProps<T> {
  /** Accessible table label (aria-label). */
  ariaLabel: string;
  columns: readonly DataTableColumn<T>[];
  rows: readonly T[];
  getRowId: (row: T) => string;
  loading?: boolean;
  errorMessage?: string | null;
  onRetry?: () => void;
  emptyTitle?: string;
  emptyDescription?: string;
  stickyHeader?: boolean;
  onRowClick?: (row: T) => void;
}

/**
 * Generic typed, responsive, accessible data table.
 * Handles loading, error, and empty states distinctly without fabricating rows.
 */
export function DataTable<T>({
  ariaLabel,
  columns,
  rows,
  getRowId,
  loading = false,
  errorMessage = null,
  onRetry,
  emptyTitle = "No records found",
  emptyDescription = "No records match the current view or filter criteria.",
  stickyHeader = false,
  onRowClick,
}: DataTableProps<T>) {
  if (loading) {
    return (
      <Paper variant="outlined">
        <LoadingState message="Loading records..." />
      </Paper>
    );
  }

  if (errorMessage) {
    return <ErrorState message={errorMessage} onRetry={onRetry} />;
  }

  if (rows.length === 0) {
    return <EmptyState title={emptyTitle} description={emptyDescription} />;
  }

  return (
    <TableContainer component={Paper} variant="outlined" sx={{ width: "100%", overflowX: "auto" }}>
      <Table aria-label={ariaLabel} size="small" stickyHeader={stickyHeader}>
        <TableHead>
          <TableRow>
            {columns.map((column) => (
              <TableCell
                key={column.id}
                align={column.align ?? "left"}
                scope="col"
                sx={{
                  fontWeight: 600,
                  minWidth: column.minWidth,
                  whiteSpace: "nowrap",
                }}
              >
                {column.label}
              </TableCell>
            ))}
          </TableRow>
        </TableHead>
        <TableBody>
          {rows.map((row) => {
            const rowId = getRowId(row);
            return (
              <TableRow
                key={rowId}
                hover
                onClick={onRowClick ? () => onRowClick(row) : undefined}
                tabIndex={onRowClick ? 0 : undefined}
                onKeyDown={
                  onRowClick
                    ? (event) => {
                        if (event.key === "Enter" || event.key === " ") {
                          event.preventDefault();
                          onRowClick(row);
                        }
                      }
                    : undefined
                }
                sx={{
                  cursor: onRowClick ? "pointer" : "default",
                }}
              >
                {columns.map((column) => (
                  <TableCell key={column.id} align={column.align ?? "left"}>
                    {typeof column.render(row) === "string" ? (
                      <Typography variant="body2">{column.render(row)}</Typography>
                    ) : (
                      column.render(row)
                    )}
                  </TableCell>
                ))}
              </TableRow>
            );
          })}
        </TableBody>
      </Table>
    </TableContainer>
  );
}
