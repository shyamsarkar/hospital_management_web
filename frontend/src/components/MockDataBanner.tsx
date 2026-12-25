import { Alert, AlertTitle } from "@mui/material";

export interface MockDataBannerProps {
  description?: string;
}

/**
 * Visually distinguishes synthetic UI fixtures from live backend data.
 * Never render synthetic records without this explicit warning banner.
 */
export function MockDataBanner({
  description = "Displayed placeholders are synthetic, non-PHI development fixtures. No live Rails backend is connected.",
}: MockDataBannerProps) {
  return (
    <Alert severity="warning" variant="outlined" role="note">
      <AlertTitle>Synthetic Fixture Data (Not Live)</AlertTitle>
      {description}
    </Alert>
  );
}
