import { MenuItem, TextField } from "@mui/material";

export type FixturePreviewMode = "records" | "loading" | "empty" | "unavailable";

export interface FixturePreviewSelectProps {
  value: FixturePreviewMode;
  onChange: (mode: FixturePreviewMode) => void;
}

/**
 * Local-only switch for synthetic preview states.
 * It does not call a backend and must not be described as a live data control.
 */
export function FixturePreviewSelect({ value, onChange }: FixturePreviewSelectProps) {
  return (
    <TextField
      select
      size="small"
      label="Fixture preview"
      value={value}
      onChange={(event) => onChange(event.target.value as FixturePreviewMode)}
      sx={{ minWidth: { xs: "100%", sm: 240 } }}
      helperText="Preview states only. This does not query Rails."
    >
      <MenuItem value="records">Synthetic records</MenuItem>
      <MenuItem value="loading">Loading</MenuItem>
      <MenuItem value="empty">Empty result</MenuItem>
      <MenuItem value="unavailable">Unavailable</MenuItem>
    </TextField>
  );
}
