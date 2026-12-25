import { Alert, AlertTitle, Box, Button, Typography } from "@mui/material";
import RefreshIcon from "@mui/icons-material/Refresh";

export interface ErrorStateProps {
  title?: string;
  message: string;
  requestId?: string | null;
  onRetry?: () => void;
  retryLabel?: string;
}

export function ErrorState({
  title = "Something went wrong",
  message,
  requestId,
  onRetry,
  retryLabel = "Try again",
}: ErrorStateProps) {
  return (
    <Alert
      severity="error"
      role="alert"
      sx={{ my: 2 }}
      action={
        onRetry ? (
          <Button color="inherit" size="small" startIcon={<RefreshIcon />} onClick={onRetry}>
            {retryLabel}
          </Button>
        ) : undefined
      }
    >
      <AlertTitle>{title}</AlertTitle>
      <Typography variant="body2">{message}</Typography>
      {requestId ? (
        <Box mt={0.5}>
          <Typography variant="caption" color="text.secondary">
            Reference ID: {requestId}
          </Typography>
        </Box>
      ) : null}
    </Alert>
  );
}
