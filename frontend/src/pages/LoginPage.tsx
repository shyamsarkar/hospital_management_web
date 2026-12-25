import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  IconButton,
  Stack,
  TextField,
  Tooltip,
  Typography,
} from "@mui/material";
import LocalHospitalIcon from "@mui/icons-material/LocalHospital";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import LightModeOutlinedIcon from "@mui/icons-material/LightModeOutlined";
import DarkModeOutlinedIcon from "@mui/icons-material/DarkModeOutlined";
import SettingsBrightnessOutlinedIcon from "@mui/icons-material/SettingsBrightnessOutlined";
import { Link as RouterLink } from "react-router-dom";
import { APP_ROUTES } from "@/app/router/routeConfig";
import { useThemePreference } from "@/app/providers/ThemeProvider";

export function LoginPage() {
  const { preference, resolvedTheme, cyclePreference } = useThemePreference();

  const themeIcon =
    preference === "system" ? (
      <SettingsBrightnessOutlinedIcon fontSize="small" />
    ) : resolvedTheme === "dark" ? (
      <DarkModeOutlinedIcon fontSize="small" />
    ) : (
      <LightModeOutlinedIcon fontSize="small" />
    );

  return (
    <Box
      sx={{
        minHeight: "100vh",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        bgcolor: "background.default",
        px: 2,
        py: 4,
        position: "relative",
      }}
    >
      <Box sx={{ position: "absolute", top: 16, right: 16 }}>
        <Tooltip title={`Theme: ${preference} (${resolvedTheme}) — click to cycle`}>
          <IconButton
            onClick={cyclePreference}
            aria-label={`Cycle theme preference (current: ${preference})`}
          >
            {themeIcon}
          </IconButton>
        </Tooltip>
      </Box>

      <Card sx={{ width: "100%", maxWidth: 440 }}>
        <CardContent sx={{ p: { xs: 3, sm: 4 } }}>
          <Stack spacing={3}>
            <Stack spacing={1} alignItems="center" textAlign="center">
              <Box
                aria-hidden="true"
                sx={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  width: 48,
                  height: 48,
                  borderRadius: 2,
                  bgcolor: "primary.main",
                  color: "primary.contrastText",
                  mb: 0.5,
                }}
              >
                <LocalHospitalIcon />
              </Box>
              <Typography variant="h1" component="h1">
                HMS Admin Portal
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Sign in to manage authorized organizations and control-plane operations.
              </Typography>
            </Stack>

            <Alert severity="info" variant="outlined">
              Authentication is not connected yet. Real cookie-session sign-in awaits the approved
              Rails API contract (Phase 3). No fake login is enabled.
            </Alert>

            <Box
              component="form"
              onSubmit={(event) => event.preventDefault()}
              noValidate
              aria-label="Sign-in form placeholder"
            >
              <Stack spacing={2}>
                <TextField
                  id="login-email"
                  label="Email address"
                  type="email"
                  autoComplete="username"
                  disabled
                  fullWidth
                  placeholder="Available after Rails auth integration"
                />
                <TextField
                  id="login-password"
                  label="Password"
                  type="password"
                  autoComplete="current-password"
                  disabled
                  fullWidth
                  placeholder="Available after Rails auth integration"
                />
                <Button variant="contained" size="large" disabled fullWidth type="submit">
                  Sign in (pending Phase 3)
                </Button>
              </Stack>
            </Box>

            <Typography variant="caption" color="text.secondary" textAlign="center">
              Browser sessions will use server-managed httpOnly cookies. Tokens are never stored in
              browser JavaScript storage.
            </Typography>

            <Button
              component={RouterLink}
              to={APP_ROUTES.dashboard}
              startIcon={<ArrowBackIcon />}
              size="small"
            >
              Return to foundation shell
            </Button>
          </Stack>
        </CardContent>
      </Card>
    </Box>
  );
}
