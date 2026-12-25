import { Card, CardContent, Typography } from "@mui/material";

export interface MetricSummaryCardProps {
  label: string;
  value: string;
  note?: string;
}

export function MetricSummaryCard({ label, value, note }: MetricSummaryCardProps) {
  return (
    <Card component="section" aria-label={label} sx={{ height: "100%" }}>
      <CardContent>
        <Typography variant="caption" color="text.secondary">
          {label}
        </Typography>
        <Typography variant="h2" component="p" sx={{ my: 1 }}>
          {value}
        </Typography>
        {note ? (
          <Typography variant="caption" color="text.secondary">
            {note}
          </Typography>
        ) : null}
      </CardContent>
    </Card>
  );
}
