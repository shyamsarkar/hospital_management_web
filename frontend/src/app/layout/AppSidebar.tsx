import {
  Box,
  Divider,
  Drawer,
  List,
  ListItem,
  ListItemButton,
  ListItemIcon,
  ListItemText,
  ListSubheader,
  Tooltip,
  Typography,
  useTheme,
} from "@mui/material";
import LocalHospitalIcon from "@mui/icons-material/LocalHospital";
import { NavLink, useLocation } from "react-router-dom";
import { useAuth } from "@/app/providers/AuthProvider";
import { NAV_GROUPS, NAV_ITEMS, renderNavIcon } from "@/app/router/routeConfig";
import { candidateLayoutTokens, type SidebarPosition } from "@/app/theme/tokens";
import { evaluateRouteAccess } from "@/lib/permissions";

export interface AppSidebarProps {
  isCollapsed: boolean;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  /** Configurable drawer side — pending owner approval (left vs right). */
  position?: SidebarPosition;
}

export function AppSidebar({
  isCollapsed,
  mobileOpen,
  onCloseMobile,
  position = candidateLayoutTokens.sidebarPosition,
}: AppSidebarProps) {
  const theme = useTheme();
  const location = useLocation();
  const { identity } = useAuth();
  const sidebarTokens = theme.palette.sidebar;
  const isRight = position === "right";

  const desktopWidth = isCollapsed
    ? candidateLayoutTokens.sidebarCollapsedWidth
    : candidateLayoutTokens.sidebarWidth;

  const renderDrawerContent = (collapsed: boolean, isMobile: boolean) => (
    <Box
      sx={{
        display: "flex",
        flexDirection: "column",
        height: "100%",
        bgcolor: sidebarTokens.background,
        color: sidebarTokens.text,
      }}
    >
      {/* Brand mark placeholder — final logo assets pending owner approval */}
      <Box
        sx={{
          display: "flex",
          alignItems: "center",
          gap: 1.5,
          px: collapsed ? 0 : 2.5,
          justifyContent: collapsed ? "center" : "flex-start",
          height: candidateLayoutTokens.headerHeight,
          flexShrink: 0,
        }}
      >
        <Box
          aria-hidden="true"
          sx={{
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            width: 34,
            height: 34,
            borderRadius: 1.5,
            bgcolor: sidebarTokens.activeBackground,
            color: sidebarTokens.activeAccent,
            flexShrink: 0,
          }}
        >
          <LocalHospitalIcon fontSize="small" />
        </Box>
        {!collapsed ? (
          <Box sx={{ minWidth: 0 }}>
            <Typography
              variant="subtitle2"
              noWrap
              sx={{ color: sidebarTokens.text, fontWeight: 700, lineHeight: 1.2 }}
            >
              Manage Hospital
            </Typography>
            <Typography
              variant="caption"
              noWrap
              sx={{ color: sidebarTokens.textMuted, display: "block" }}
            >
              Control Plane Shell
            </Typography>
          </Box>
        ) : null}
      </Box>

      <Divider sx={{ borderColor: sidebarTokens.border }} />

      <Box
        component="nav"
        aria-label="Primary navigation"
        sx={{ flex: 1, overflowY: "auto", overflowX: "hidden", py: 1.5 }}
      >
        {NAV_GROUPS.map((group) => {
          const items = NAV_ITEMS.filter((item) => {
            if (!item.showInSidebar || item.group !== group) {
              return false;
            }
            if (!identity) {
              return true;
            }
            const access = evaluateRouteAccess(identity, {
              requiredPermission: item.requiredPermission,
              requireHospital: item.requireHospital,
            });
            return access.allowed || access.reason === "hospital_required";
          });
          if (items.length === 0) {
            return null;
          }

          return (
            <List
              key={group}
              dense
              subheader={
                !collapsed ? (
                  <ListSubheader
                    disableSticky
                    sx={{
                      bgcolor: "transparent",
                      color: sidebarTokens.textMuted,
                      fontSize: "11px",
                      fontWeight: 600,
                      letterSpacing: "0.06em",
                      textTransform: "uppercase",
                      lineHeight: "28px",
                      px: 2.5,
                    }}
                  >
                    {group}
                  </ListSubheader>
                ) : undefined
              }
              sx={{ py: 0.5 }}
            >
              {items.map((item) => {
                const isActive =
                  location.pathname === item.path ||
                  (item.path !== "/" && location.pathname.startsWith(`${item.path}/`));

                const button = (
                  <ListItemButton
                    component={NavLink}
                    to={item.path}
                    onClick={isMobile ? onCloseMobile : undefined}
                    selected={isActive}
                    aria-current={isActive ? "page" : undefined}
                    sx={{
                      mx: 1,
                      px: collapsed ? 0 : 1.5,
                      py: 1,
                      borderRadius: 1.5,
                      justifyContent: collapsed ? "center" : "flex-start",
                      color: isActive ? sidebarTokens.activeAccent : sidebarTokens.text,
                      bgcolor: isActive ? sidebarTokens.activeBackground : "transparent",
                      "&:hover": {
                        bgcolor: isActive
                          ? sidebarTokens.activeBackground
                          : sidebarTokens.hoverBackground,
                      },
                      "&.Mui-selected": {
                        bgcolor: sidebarTokens.activeBackground,
                        "&:hover": {
                          bgcolor: sidebarTokens.activeBackground,
                        },
                      },
                    }}
                  >
                    <ListItemIcon
                      sx={{
                        minWidth: collapsed ? 0 : 36,
                        justifyContent: "center",
                        color: isActive ? sidebarTokens.activeAccent : sidebarTokens.textMuted,
                      }}
                    >
                      {renderNavIcon(item.icon)}
                    </ListItemIcon>
                    {!collapsed ? (
                      <ListItemText
                        primary={item.label}
                        slotProps={{
                          primary: {
                            variant: "body2",
                            noWrap: true,
                            fontWeight: isActive ? 600 : 500,
                          },
                        }}
                      />
                    ) : null}
                  </ListItemButton>
                );

                return (
                  <ListItem key={item.path} disablePadding sx={{ display: "block", mb: 0.25 }}>
                    {collapsed ? (
                      <Tooltip title={item.label} placement="right">
                        {button}
                      </Tooltip>
                    ) : (
                      button
                    )}
                  </ListItem>
                );
              })}
            </List>
          );
        })}
      </Box>

      <Divider sx={{ borderColor: sidebarTokens.border }} />

      <Box sx={{ px: collapsed ? 1 : 2.5, py: 1.5, textAlign: collapsed ? "center" : "left" }}>
        <Typography
          variant="caption"
          sx={{ color: sidebarTokens.textMuted, display: "block", lineHeight: 1.4 }}
        >
          {collapsed ? "MH" : "Manage Hospital · Web Portal"}
        </Typography>
      </Box>
    </Box>
  );

  return (
    <Box
      component="aside"
      aria-label="Sidebar"
      data-sidebar-position={position}
      sx={{
        width: { md: desktopWidth },
        flexShrink: { md: 0 },
        transition: theme.transitions.create("width", {
          easing: theme.transitions.easing.sharp,
          duration: theme.transitions.duration.shorter,
        }),
      }}
    >
      {/* Mobile temporary drawer */}
      <Drawer
        anchor={position}
        variant="temporary"
        open={mobileOpen}
        onClose={onCloseMobile}
        ModalProps={{ keepMounted: true }}
        sx={{
          display: { xs: "block", md: "none" },
          "& .MuiDrawer-paper": {
            width: candidateLayoutTokens.sidebarWidth,
            boxSizing: "border-box",
            border: "none",
          },
        }}
      >
        {renderDrawerContent(false, true)}
      </Drawer>

      {/* Desktop permanent drawer (side is configurable via `position` prop/token) */}
      <Drawer
        anchor={position}
        variant="permanent"
        open
        sx={{
          display: { xs: "none", md: "block" },
          "& .MuiDrawer-paper": {
            width: desktopWidth,
            boxSizing: "border-box",
            borderRight: isRight ? "none" : `1px solid ${sidebarTokens.border}`,
            borderLeft: isRight ? `1px solid ${sidebarTokens.border}` : "none",
            overflowX: "hidden",
            transition: theme.transitions.create("width", {
              easing: theme.transitions.easing.sharp,
              duration: theme.transitions.duration.shorter,
            }),
          },
        }}
      >
        {renderDrawerContent(isCollapsed, false)}
      </Drawer>
    </Box>
  );
}
