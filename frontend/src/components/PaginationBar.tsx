import { Paper, TablePagination } from "@mui/material";

export interface PaginationBarProps {
  /** 1-indexed page number matching the proposed API `page` convention. */
  page: number;
  /** Rows per page (proposed backend max 100). */
  perPage: number;
  /** Total row count reported by the server; pass -1 if total is unknown. */
  totalCount: number;
  onPageChange: (nextPage: number) => void;
  onPerPageChange: (nextPerPage: number) => void;
  perPageOptions?: readonly number[];
  disabled?: boolean;
}

/**
 * Accessible server-pagination bar wrapper around MUI `TablePagination`.
 * Uses 1-indexed `page` externally to align with proposed `page`/`per_page` API params.
 */
export function PaginationBar({
  page,
  perPage,
  totalCount,
  onPageChange,
  onPerPageChange,
  perPageOptions = [10, 25, 50, 100],
  disabled = false,
}: PaginationBarProps) {
  const zeroBasedPage = Math.max(0, page - 1);

  return (
    <Paper variant="outlined" sx={{ width: "100%" }}>
      <TablePagination
        component="div"
        count={totalCount}
        page={zeroBasedPage}
        rowsPerPage={perPage}
        rowsPerPageOptions={[...perPageOptions]}
        onPageChange={(_event, nextZeroBased) => {
          if (!disabled) {
            onPageChange(nextZeroBased + 1);
          }
        }}
        onRowsPerPageChange={(event) => {
          if (!disabled) {
            const parsed = Number.parseInt(event.target.value, 10);
            if (!Number.isNaN(parsed)) {
              onPerPageChange(parsed);
            }
          }
        }}
        slotProps={{
          select: {
            inputProps: { "aria-label": "Rows per page" },
            disabled,
          },
          actions: {
            previousButton: { disabled: disabled || zeroBasedPage <= 0 },
            nextButton: {
              disabled:
                disabled || (totalCount >= 0 && (zeroBasedPage + 1) * perPage >= totalCount),
            },
          },
        }}
      />
    </Paper>
  );
}
