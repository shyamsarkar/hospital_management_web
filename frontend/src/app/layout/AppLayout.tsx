import { useState, type ReactNode } from "react";
import { Box, Link } from "@mui/material";
import { Outlet } from "react-router-dom";
import { AppHeader } from "./AppHeader";
import { AppSidebar } from "./AppSidebar";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { candidateLayoutTokens, type SidebarPosition } from "@/app/theme/tokens";

export interface AppLayoutProps {
  children?: ReactNode;
  /**
   * Configurable sidebar placement ("left" | "right").
   * Defaults to `candidateLayoutTokens.sidebarPosition` so the pending design
   * decision can be flipped in one place without rewriting shell code.
   */
  sidebarPosition?: SidebarPosition;
}

export function AppLayout({
  children,
  sidebarPosition = candidateLayoutTokens.sidebarPosition,
}: AppLayoutProps) {
  const [isDesktopSidebarCollapsed, setIsDesktopSidebarCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <Box
      data-sidebar-position={sidebarPosition}
      sx={{
        display: "flex",
        flexDirection: sidebarPosition === "right" ? "row-reverse" : "row",
        minHeight: "100vh",
        width: "100%",
        bgcolor: "background.default",
      }}
    >
      <Link
        href="#main-content"
        underline="none"
        sx={{
          position: "fixed",
          top: -64,
          left: 16,
          zIndex: 1500,
          bgcolor: "primary.main",
          color: "primary.contrastText",
          px: 2,
          py: 1,
          borderRadius: 1,
          "&:focus": {
            top: 12,
          },
        }}
      >
        Skip to main content
      </Link>

      <AppSidebar
        position={sidebarPosition}
        isCollapsed={isDesktopSidebarCollapsed}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />

      <Box
        sx={{
          display: "flex",
          flexDirection: "column",
          flex: 1,
          minWidth: 0,
          minHeight: "100vh",
        }}
      >
        <AppHeader
          isDesktopSidebarCollapsed={isDesktopSidebarCollapsed}
          onToggleDesktopSidebar={() => setIsDesktopSidebarCollapsed((prev) => !prev)}
          onOpenMobileSidebar={() => setMobileOpen(true)}
        />

        <Box
          component="main"
          id="main-content"
          tabIndex={-1}
          sx={{
            flex: 1,
            minWidth: 0,
            outline: "none",
          }}
        >
          <ErrorBoundary>{children ?? <Outlet />}</ErrorBoundary>
        </Box>
      </Box>
    </Box>
  );
}
