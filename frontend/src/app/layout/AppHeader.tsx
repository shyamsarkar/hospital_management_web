import { useState, type MouseEvent } from "react";
import {
  AppBar,
  Avatar,
  Box,
  Chip,
  Divider,
  IconButton,
  ListItemIcon,
  Menu,
  MenuItem,
  Toolbar,
  Tooltip,
  Typography,
} from "@mui/material";
import MenuIcon from "@mui/icons-material/Menu";
import MenuOpenIcon from "@mui/icons-material/MenuOpen";
import LightModeOutlinedIcon from "@mui/icons-material/LightModeOutlined";
import DarkModeOutlinedIcon from "@mui/icons-material/DarkModeOutlined";
import SettingsBrightnessOutlinedIcon from "@mui/icons-material/SettingsBrightnessOutlined";
import LoginOutlinedIcon from "@mui/icons-material/LoginOutlined";
import LogoutOutlinedIcon from "@mui/icons-material/LogoutOutlined";
import SettingsOutlinedIcon from "@mui/icons-material/SettingsOutlined";
import CheckIcon from "@mui/icons-material/Check";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/app/providers/AuthProvider";
import { useNotification } from "@/app/providers/NotificationProvider";
import { useThemePreference, type ThemePreference } from "@/app/providers/ThemeProvider";
import { candidateLayoutTokens } from "@/app/theme/tokens";
import { APP_ROUTES } from "@/app/router/routeConfig";
import { HospitalSwitcher } from "@/components/HospitalSwitcher";

export interface AppHeaderProps {
  isDesktopSidebarCollapsed: boolean;
  onToggleDesktopSidebar: () => void;
  onOpenMobileSidebar: () => void;
}

const THEME_LABELS: Record<ThemePreference, string> = {
  light: "Light",
  dark: "Dark",
  system: "System",
};

function getAvatarInitials(email: string | undefined): string {
  if (!email) {
    return "?";
  }
  const local = email.split("@")[0]?.trim() ?? "";
  return local.slice(0, 2).toUpperCase() || "?";
}

export function AppHeader({
  isDesktopSidebarCollapsed,
  onToggleDesktopSidebar,
  onOpenMobileSidebar,
}: AppHeaderProps) {
  const navigate = useNavigate();
  const { preference, resolvedTheme, setPreference } = useThemePreference();
  const {
    status,
    identity,
    isSuperAdmin,
    selectedHospital,
    hospitalPermissions,
    globalPermissions,
    logout,
  } = useAuth();
  const { notify } = useNotification();

  const [themeAnchor, setThemeAnchor] = useState<HTMLElement | null>(null);
  const [userAnchor, setUserAnchor] = useState<HTMLElement | null>(null);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const handleOpenThemeMenu = (event: MouseEvent<HTMLElement>) => {
    setThemeAnchor(event.currentTarget);
  };

  const handleSelectTheme = (next: ThemePreference) => {
    setPreference(next);
    setThemeAnchor(null);
  };

  const handleOpenUserMenu = (event: MouseEvent<HTMLElement>) => {
    setUserAnchor(event.currentTarget);
  };

  const handleNavigate = (path: string) => {
    setUserAnchor(null);
    navigate(path);
  };

  const handleLogout = async () => {
    setUserAnchor(null);
    setIsLoggingOut(true);
    try {
      const outcome = await logout();
      if (outcome.confirmed) {
        notify("Signed out successfully.", "info");
      } else {
        notify(
          "Signed out locally, but the server logout could not be confirmed.",
          "warning",
        );
      }
      navigate(APP_ROUTES.login, { replace: true });
    } finally {
      setIsLoggingOut(false);
    }
  };

  const activeMembership =
    selectedHospital && identity
      ? identity.memberships.find((m) => m.hospital.id === selectedHospital.id)
      : undefined;

  const themeIcon =
    preference === "system" ? (
      <SettingsBrightnessOutlinedIcon fontSize="small" />
    ) : resolvedTheme === "dark" ? (
      <DarkModeOutlinedIcon fontSize="small" />
    ) : (
      <LightModeOutlinedIcon fontSize="small" />
    );

  return (
    <AppBar
      position="sticky"
      color="default"
      elevation={0}
      sx={{
        height: candidateLayoutTokens.headerHeight,
        justifyContent: "center",
        bgcolor: "background.paper",
        borderBottom: 1,
        borderColor: "divider",
      }}
    >
      <Toolbar sx={{ gap: 1, minHeight: `${candidateLayoutTokens.headerHeight}px !important` }}>
        <IconButton
          color="inherit"
          aria-label="Open navigation menu"
          edge="start"
          onClick={onOpenMobileSidebar}
          sx={{ display: { md: "none" } }}
        >
          <MenuIcon />
        </IconButton>

        <IconButton
          color="inherit"
          aria-label={isDesktopSidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
          edge="start"
          onClick={onToggleDesktopSidebar}
          sx={{ display: { xs: "none", md: "inline-flex" } }}
        >
          {isDesktopSidebarCollapsed ? <MenuIcon /> : <MenuOpenIcon />}
        </IconButton>

        <Typography
          variant="subtitle1"
          component="span"
          noWrap
          sx={{ fontWeight: 600, display: { xs: "none", sm: "inline", md: "none" } }}
        >
          Manage Hospital
        </Typography>

        {status === "authenticated" ? (
          <>
            <HospitalSwitcher variant="header" />
            {isSuperAdmin && !selectedHospital ? (
              <Chip
                label="Global Scope"
                size="small"
                color="primary"
                variant="outlined"
                sx={{ display: { xs: "none", lg: "inline-flex" } }}
              />
            ) : selectedHospital ? (
              <Chip
                label={activeMembership ? activeMembership.role.name : isSuperAdmin ? "Super Admin" : "Active"}
                size="small"
                color="info"
                variant="outlined"
                sx={{ display: { xs: "none", lg: "inline-flex" } }}
              />
            ) : (
              <Chip
                label="No hospital selected"
                size="small"
                color="warning"
                variant="outlined"
                sx={{ display: { xs: "none", lg: "inline-flex" } }}
              />
            )}
          </>
        ) : (
          <Chip
            label="Not signed in"
            size="small"
            color="default"
            variant="outlined"
            sx={{ display: { xs: "none", sm: "inline-flex" } }}
          />
        )}

        <Box sx={{ flexGrow: 1 }} />

        <Tooltip title={`Theme: ${THEME_LABELS[preference]} (${resolvedTheme})`}>
          <IconButton
            color="inherit"
            aria-label={`Change theme (current: ${THEME_LABELS[preference]})`}
            aria-haspopup="menu"
            aria-expanded={Boolean(themeAnchor)}
            onClick={handleOpenThemeMenu}
          >
            {themeIcon}
          </IconButton>
        </Tooltip>

        <Menu
          anchorEl={themeAnchor}
          open={Boolean(themeAnchor)}
          onClose={() => setThemeAnchor(null)}
          anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
          transformOrigin={{ vertical: "top", horizontal: "right" }}
        >
          {(["light", "dark", "system"] as const).map((option) => (
            <MenuItem
              key={option}
              selected={preference === option}
              onClick={() => handleSelectTheme(option)}
            >
              <ListItemIcon>
                {preference === option ? (
                  <CheckIcon fontSize="small" />
                ) : option === "light" ? (
                  <LightModeOutlinedIcon fontSize="small" />
                ) : option === "dark" ? (
                  <DarkModeOutlinedIcon fontSize="small" />
                ) : (
                  <SettingsBrightnessOutlinedIcon fontSize="small" />
                )}
              </ListItemIcon>
              <Typography variant="body2">{THEME_LABELS[option]}</Typography>
            </MenuItem>
          ))}
        </Menu>

        <Tooltip title={identity ? identity.user.email : "Account menu"}>
          <IconButton
            color="inherit"
            aria-label="Open account menu"
            aria-haspopup="menu"
            aria-expanded={Boolean(userAnchor)}
            onClick={handleOpenUserMenu}
            sx={{ p: 0.5 }}
          >
            <Avatar
              sx={{
                width: 32,
                height: 32,
                fontSize: 13,
                bgcolor: identity ? "primary.main" : "action.selected",
                color: identity ? "primary.contrastText" : "text.primary",
              }}
            >
              {getAvatarInitials(identity?.user.email)}
            </Avatar>
          </IconButton>
        </Tooltip>

        <Menu
          anchorEl={userAnchor}
          open={Boolean(userAnchor)}
          onClose={() => setUserAnchor(null)}
          anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
          transformOrigin={{ vertical: "top", horizontal: "right" }}
          slotProps={{ paper: { sx: { width: 280 } } }}
        >
          {status === "authenticated" && identity ? (
            <Box sx={{ px: 2, py: 1.5 }}>
              <Typography variant="subtitle2" noWrap>
                {identity.user.email}
              </Typography>
              <Typography variant="caption" color="text.secondary" display="block">
                {isSuperAdmin
                  ? "Platform Super Admin"
                  : activeMembership
                    ? `${activeMembership.role.name} · ${activeMembership.hospital.name}`
                    : "No hospital selected"}
              </Typography>
              <Typography variant="caption" color="text.secondary" display="block" sx={{ mt: 0.5 }}>
                {selectedHospital
                  ? `Hospital permissions: ${hospitalPermissions.size}`
                  : "Hospital permissions: 0"}
                {isSuperAdmin ? ` · Global permissions: ${globalPermissions.size}` : ""}
              </Typography>
            </Box>
          ) : (
            <Box sx={{ px: 2, py: 1.5 }}>
              <Typography variant="subtitle2">Not signed in</Typography>
              <Typography variant="caption" color="text.secondary">
                Sign in with your Manage Hospital account to access authorized resources.
              </Typography>
            </Box>
          )}
          <Divider />
          {status === "authenticated"
            ? [
                <MenuItem key="settings" onClick={() => handleNavigate(APP_ROUTES.settings)}>
                  <ListItemIcon>
                    <SettingsOutlinedIcon fontSize="small" />
                  </ListItemIcon>
                  <Typography variant="body2">Settings</Typography>
                </MenuItem>,
                <MenuItem
                  key="logout"
                  onClick={() => void handleLogout()}
                  disabled={isLoggingOut}
                >
                  <ListItemIcon>
                    <LogoutOutlinedIcon fontSize="small" />
                  </ListItemIcon>
                  <Typography variant="body2">Sign out</Typography>
                </MenuItem>,
              ]
            : (
                <MenuItem onClick={() => handleNavigate(APP_ROUTES.login)}>
                  <ListItemIcon>
                    <LoginOutlinedIcon fontSize="small" />
                  </ListItemIcon>
                  <Typography variant="body2">Sign-in screen</Typography>
                </MenuItem>
              )}
        </Menu>
      </Toolbar>
    </AppBar>
  );
}
