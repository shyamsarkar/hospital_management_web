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
import SettingsOutlinedIcon from "@mui/icons-material/SettingsOutlined";
import CheckIcon from "@mui/icons-material/Check";
import { useNavigate } from "react-router-dom";
import { useThemePreference, type ThemePreference } from "@/app/providers/ThemeProvider";
import { candidateLayoutTokens } from "@/app/theme/tokens";
import { APP_ROUTES } from "@/app/router/routeConfig";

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

export function AppHeader({
  isDesktopSidebarCollapsed,
  onToggleDesktopSidebar,
  onOpenMobileSidebar,
}: AppHeaderProps) {
  const navigate = useNavigate();
  const { preference, resolvedTheme, setPreference } = useThemePreference();

  const [themeAnchor, setThemeAnchor] = useState<HTMLElement | null>(null);
  const [userAnchor, setUserAnchor] = useState<HTMLElement | null>(null);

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
          sx={{ fontWeight: 600, display: { xs: "inline", md: "none" } }}
        >
          HMS Admin
        </Typography>

        <Chip
          label="Foundation Shell · No Live API"
          size="small"
          color="info"
          variant="outlined"
          sx={{ display: { xs: "none", sm: "inline-flex" } }}
        />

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

        <Tooltip title="Account menu (placeholder)">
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
                bgcolor: "action.selected",
                color: "text.primary",
              }}
            >
              ?
            </Avatar>
          </IconButton>
        </Tooltip>

        <Menu
          anchorEl={userAnchor}
          open={Boolean(userAnchor)}
          onClose={() => setUserAnchor(null)}
          anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
          transformOrigin={{ vertical: "top", horizontal: "right" }}
          slotProps={{ paper: { sx: { width: 250 } } }}
        >
          <Box sx={{ px: 2, py: 1.5 }}>
            <Typography variant="subtitle2">Not signed in</Typography>
            <Typography variant="caption" color="text.secondary">
              User session placeholder — authentication connects in Phase 3.
            </Typography>
          </Box>
          <Divider />
          <MenuItem onClick={() => handleNavigate(APP_ROUTES.settings)}>
            <ListItemIcon>
              <SettingsOutlinedIcon fontSize="small" />
            </ListItemIcon>
            <Typography variant="body2">Settings</Typography>
          </MenuItem>
          <MenuItem onClick={() => handleNavigate(APP_ROUTES.login)}>
            <ListItemIcon>
              <LoginOutlinedIcon fontSize="small" />
            </ListItemIcon>
            <Typography variant="body2">Sign-in screen</Typography>
          </MenuItem>
        </Menu>
      </Toolbar>
    </AppBar>
  );
}
