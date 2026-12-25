import type { ReactNode } from "react";
import { Button, IconButton, InputAdornment, Stack, TextField } from "@mui/material";
import SearchIcon from "@mui/icons-material/Search";
import ClearIcon from "@mui/icons-material/Clear";

export interface SearchFilterBarProps {
  searchValue: string;
  onSearchChange: (value: string) => void;
  searchLabel?: string;
  placeholder?: string;
  filters?: ReactNode;
  onReset?: () => void;
  resetDisabled?: boolean;
}

/**
 * Reusable accessible search and filter toolbar for server-backed list screens.
 * Never logs or persists search input (avoids putting sensitive terms in storage).
 */
export function SearchFilterBar({
  searchValue,
  onSearchChange,
  searchLabel = "Search",
  placeholder = "Search...",
  filters,
  onReset,
  resetDisabled = false,
}: SearchFilterBarProps) {
  return (
    <Stack
      direction={{ xs: "column", sm: "row" }}
      spacing={1.5}
      alignItems={{ xs: "stretch", sm: "center" }}
      flexWrap="wrap"
      useFlexGap
    >
      <TextField
        size="small"
        label={searchLabel}
        placeholder={placeholder}
        value={searchValue}
        onChange={(event) => onSearchChange(event.target.value)}
        sx={{ minWidth: { xs: "100%", sm: 260 }, flex: { sm: "1 1 260px" }, maxWidth: { sm: 400 } }}
        slotProps={{
          input: {
            startAdornment: (
              <InputAdornment position="start">
                <SearchIcon fontSize="small" aria-hidden="true" />
              </InputAdornment>
            ),
            endAdornment: searchValue ? (
              <InputAdornment position="end">
                <IconButton
                  size="small"
                  aria-label="Clear search"
                  onClick={() => onSearchChange("")}
                  edge="end"
                >
                  <ClearIcon fontSize="small" />
                </IconButton>
              </InputAdornment>
            ) : undefined,
          },
        }}
      />

      {filters}

      {onReset ? (
        <Button variant="text" size="small" onClick={onReset} disabled={resetDisabled}>
          Reset filters
        </Button>
      ) : null}
    </Stack>
  );
}
