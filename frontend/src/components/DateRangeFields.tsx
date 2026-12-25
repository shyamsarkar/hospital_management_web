import { Stack, TextField } from "@mui/material";
import { isDateRangeInvalid } from "@/lib/dateRange";

export interface DateRangeFieldsProps {
  from: string;
  to: string;
  onFromChange: (value: string) => void;
  onToChange: (value: string) => void;
  disabled?: boolean;
}

export function DateRangeFields({
  from,
  to,
  onFromChange,
  onToChange,
  disabled = false,
}: DateRangeFieldsProps) {
  const invalid = isDateRangeInvalid(from, to);

  return (
    <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5}>
      <TextField
        size="small"
        type="date"
        label="From date"
        value={from}
        disabled={disabled}
        error={invalid}
        onChange={(event) => onFromChange(event.target.value)}
        sx={{ minWidth: 160 }}
        slotProps={{ inputLabel: { shrink: true } }}
      />
      <TextField
        size="small"
        type="date"
        label="To date"
        value={to}
        disabled={disabled}
        error={invalid}
        helperText={invalid ? "Start date must be on or before the end date." : undefined}
        onChange={(event) => onToChange(event.target.value)}
        sx={{ minWidth: 160 }}
        slotProps={{ inputLabel: { shrink: true } }}
      />
    </Stack>
  );
}
