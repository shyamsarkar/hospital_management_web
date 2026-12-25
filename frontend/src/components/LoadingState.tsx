import { Box, CircularProgress, Typography } from "@mui/material";

export interface LoadingStateProps {
  message?: string;
  minHeight?: number | string;
}

export function LoadingState({ message = "Loading...", minHeight = 200 }: LoadingStateProps) {
  return (
    <Box
      role="status"
      aria-live="polite"
      aria-busy="true"
      sx={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: 2,
        minHeight,
        p: 3,
        textAlign: "center",
      }}
    >
      <CircularProgress size={32} aria-hidden="true" />
      <Typography variant="body2" color="text.secondary">
        {message}
      </Typography>
    </Box>
  );
}
