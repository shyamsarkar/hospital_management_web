import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";
import { Alert, Snackbar, type AlertColor } from "@mui/material";

export interface NotificationMessage {
  id: number;
  message: string;
  severity?: AlertColor;
  autoHideDuration?: number;
}

export interface NotificationContextValue {
  notify: (message: string, severity?: AlertColor, autoHideDuration?: number) => void;
  dismiss: () => void;
}

const NotificationContext = createContext<NotificationContextValue | null>(null);

/**
 * Lightweight MUI Snackbar/Alert notification provider.
 * Do NOT pass PHI, secrets, or raw backend payloads to `notify`.
 */
export function NotificationProvider({ children }: { children: ReactNode }) {
  const [current, setCurrent] = useState<NotificationMessage | null>(null);

  const notify = useCallback(
    (message: string, severity: AlertColor = "info", autoHideDuration = 5000) => {
      setCurrent({
        id: Date.now(),
        message,
        severity,
        autoHideDuration,
      });
    },
    [],
  );

  const dismiss = useCallback(() => {
    setCurrent(null);
  }, []);

  const handleClose = useCallback((_event?: React.SyntheticEvent | Event, reason?: string) => {
    if (reason === "clickaway") {
      return;
    }
    setCurrent(null);
  }, []);

  const value = useMemo<NotificationContextValue>(() => ({ notify, dismiss }), [notify, dismiss]);

  return (
    <NotificationContext.Provider value={value}>
      {children}
      <Snackbar
        key={current?.id}
        open={Boolean(current)}
        autoHideDuration={current?.autoHideDuration ?? 5000}
        onClose={handleClose}
        anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
      >
        <Alert
          onClose={handleClose}
          severity={current?.severity ?? "info"}
          variant="filled"
          role="status"
          aria-live="polite"
          sx={{ width: "100%" }}
        >
          {current?.message}
        </Alert>
      </Snackbar>
    </NotificationContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useNotification(): NotificationContextValue {
  const ctx = useContext(NotificationContext);
  if (!ctx) {
    throw new Error("useNotification must be used within NotificationProvider.");
  }
  return ctx;
}
