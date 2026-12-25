import type { ReactNode } from "react";
import { Alert, Box, Typography } from "@mui/material";

export interface ProtectedRouteProps {
  children: ReactNode;
  /**
   * Optional route label shown in development status notices.
   * No fake authentication or client-side authorization is performed here.
   */
  routeLabel?: string;
}

/**
 * Placeholder route boundary for Phase 2 (React foundation & shell).
 *
 * Security note:
 * - Real authentication (server-managed httpOnly cookie session via `/auth/me`)
 *   and permission checks are deferred to Phase 3 once the Rails OpenAPI
 *   contract is approved.
 * - This component intentionally does NOT fake a signed-in user, store tokens,
 *   or simulate RBAC decisions.
 */
export function ProtectedRoute({ children, routeLabel }: ProtectedRouteProps) {
  return (
    <Box>
      <Box sx={{ maxWidth: 1360, mx: "auto", px: { xs: 2, sm: 3, md: 4 }, pt: { xs: 2, sm: 2.5 } }}>
        <Alert severity="info" variant="outlined" role="note">
          <Typography variant="body2">
            <strong>Foundation preview</strong>
            {routeLabel ? ` (${routeLabel})` : ""}: Session authentication and server-enforced
            authorization are not yet connected. Waiting for the approved Rails API contract (Phase
            3).
          </Typography>
        </Alert>
      </Box>
      {children}
    </Box>
  );
}
