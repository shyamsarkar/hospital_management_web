import { Component, type ReactNode } from "react";
import { Box, Container } from "@mui/material";
import { ErrorState } from "./ErrorState";

interface ErrorBoundaryProps {
  children: ReactNode;
  fallbackTitle?: string;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

/**
 * Catches unexpected rendering errors without leaking stack traces, internal
 * payloads, or sensitive information into the UI or console logs.
 */
export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  public override state: ErrorBoundaryState = { hasError: false };

  public static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  public override componentDidCatch(): void {
    // Intentionally omit raw error payloads/PHI from logs in production.
  }

  private handleReset = (): void => {
    this.setState({ hasError: false });
  };

  public override render(): ReactNode {
    if (this.state.hasError) {
      return (
        <Container maxWidth="md" sx={{ py: 6 }}>
          <Box>
            <ErrorState
              title={this.props.fallbackTitle ?? "Unexpected interface error"}
              message="This section failed to render. You can retry without reloading the full portal."
              onRetry={this.handleReset}
              retryLabel="Reload section"
            />
          </Box>
        </Container>
      );
    }

    return this.props.children;
  }
}
