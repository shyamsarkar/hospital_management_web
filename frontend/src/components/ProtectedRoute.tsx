import type { ReactNode } from "react";
import { Box, Card, CardContent, Stack, Typography } from "@mui/material";
import LockOutlinedIcon from "@mui/icons-material/LockOutlined";
import LocalHospitalOutlinedIcon from "@mui/icons-material/LocalHospitalOutlined";
import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "@/app/providers/AuthProvider";
import { APP_ROUTES } from "@/app/router/routeConfig";
import { EmptyState } from "@/components/EmptyState";
import { ErrorState } from "@/components/ErrorState";
import { HospitalSwitcher } from "@/components/HospitalSwitcher";
import { LoadingState } from "@/components/LoadingState";
import { evaluateRouteAccess } from "@/lib/permissions";

export interface ProtectedRouteProps {
  children: ReactNode;
  routeLabel?: string;
  /** Exact permission code from Rails `Authorization::Permissions::CATALOG`. */
  requiredPermission?: string;
  /** Requires a selected active hospital for non-Super-Admin users. */
  requireHospital?: boolean;
}

/**
 * Route-level authentication and permission boundary backed by `AuthProvider`.
 *
 * Security note:
 * - Waits for server-verified `GET /api/v1/auth/me` before rendering children.
 * - Redirects unauthenticated users to `/login` with a non-sensitive return path.
 * - UI permission checks mirror server-supplied permissions for UX only; Rails
 *   remains authoritative on every API request.
 */
export function ProtectedRoute({
  children,
  routeLabel,
  requiredPermission,
  requireHospital = false,
}: ProtectedRouteProps) {
  const location = useLocation();
  const { status, identity, restoreError, retrySessionRestore } = useAuth();

  if (status === "restoring") {
    return (
      <Box sx={{ maxWidth: 1360, mx: "auto", px: { xs: 2, sm: 3, md: 4 }, py: 6 }}>
        <LoadingState message="Verifying your session..." />
      </Box>
    );
  }

  if (status === "error") {
    return (
      <Box sx={{ maxWidth: 720, mx: "auto", px: { xs: 2, sm: 3, md: 4 }, py: 6 }}>
        <ErrorState
          title="Unable to verify session"
          message={
            restoreError?.message ??
            "We could not contact the authentication server. Check your connection and try again."
          }
          requestId={restoreError?.requestId}
          onRetry={() => void retrySessionRestore()}
        />
      </Box>
    );
  }

  if (status === "unauthenticated" || !identity) {
    return (
      <Navigate to={APP_ROUTES.login} state={{ from: location.pathname }} replace />
    );
  }

  const access = evaluateRouteAccess(identity, { requiredPermission, requireHospital });

  if (!access.allowed && access.reason === "hospital_required") {
    return (
      <Box sx={{ maxWidth: 640, mx: "auto", px: { xs: 2, sm: 3, md: 4 }, py: 6 }}>
        <Card>
          <CardContent sx={{ p: { xs: 3, sm: 4 } }}>
            <Stack spacing={2.5}>
              <Stack direction="row" spacing={1.5} alignItems="center">
                <LocalHospitalOutlinedIcon color="primary" />
                <Typography variant="h2" component="h1">
                  Select a hospital to continue
                </Typography>
              </Stack>
              <Typography variant="body2" color="text.secondary">
                {routeLabel ? `${routeLabel} requires` : "This page requires"} an active hospital
                context. Choose one of your authorized hospitals below.
              </Typography>
              <HospitalSwitcher variant="inline" labelId="route-hospital-switcher-label" />
            </Stack>
          </CardContent>
        </Card>
      </Box>
    );
  }

  if (!access.allowed) {
    return (
      <Box sx={{ maxWidth: 720, mx: "auto", px: { xs: 2, sm: 3, md: 4 }, py: 6 }}>
        <EmptyState
          icon={<LockOutlinedIcon fontSize="large" />}
          title="Access denied"
          description={`You do not have permission to view ${routeLabel ?? "this page"} in the current context. Switch to another authorized hospital or contact your administrator.`}
        />
      </Box>
    );
  }

  return <>{children}</>;
}
