import type { ReactNode } from "react";
import { Grid, Typography } from "@mui/material";

export interface DetailFieldItem {
  label: string;
  value: ReactNode;
  fullWidth?: boolean;
}

export interface DetailFieldListProps {
  items: readonly DetailFieldItem[];
}

/**
 * Shared accessible definition-list layout for module detail dialogs/panels.
 */
export function DetailFieldList({ items }: DetailFieldListProps) {
  return (
    <Grid container component="dl" spacing={2} sx={{ m: 0 }}>
      {items.map((item) => (
        <Grid key={item.label} size={{ xs: 12, sm: item.fullWidth ? 12 : 6 }}>
          <Typography component="dt" variant="caption" color="text.secondary" display="block">
            {item.label}
          </Typography>
          <Typography
            component="dd"
            variant="body2"
            sx={{ m: 0, mt: 0.25, wordBreak: "break-word" }}
          >
            {item.value}
          </Typography>
        </Grid>
      ))}
    </Grid>
  );
}
