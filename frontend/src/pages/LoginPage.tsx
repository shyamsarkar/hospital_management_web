import { useState } from "react";
import {
  Alert,
  Box,
  Button,
  Card,
  CardContent,
  CircularProgress,
  IconButton,
  Stack,
  TextField,
  Tooltip,
  Typography,
} from "@mui/material";
import LocalHospitalIcon from "@mui/icons-material/LocalHospital";
import LightModeOutlinedIcon from "@mui/icons-material/LightModeOutlined";
import DarkModeOutlinedIcon from "@mui/icons-material/DarkModeOutlined";
import SettingsBrightnessOutlinedIcon from "@mui/icons-material/SettingsBrightnessOutlined";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Navigate, useLocation, useNavigate } from "react-router-dom";
import { z } from "zod";
import { mapApiError } from "@/api/errors";
import { useAuth } from "@/app/providers/AuthProvider";
import { useThemePreference } from "@/app/providers/ThemeProvider";
import { APP_ROUTES } from "@/app/router/routeConfig";

const loginSchema = z.object({
  email: z.string().trim().min(1, "Email address is required.").email("Enter a valid email address."),
  password: z.string().min(1, "Password is required."),
});

type LoginFormValues = z.infer<typeof loginSchema>;

function getSafeReturnPath(state: unknown): string {
  if (!state || typeof state !== "object") {
    return APP_ROUTES.dashboard;
  }
  const from = (state as { from?: unknown }).from;
  if (
    typeof from !== "string" ||
    !from.startsWith("/") ||
    from.startsWith("//") ||
    from.includes(":") ||
    from === APP_ROUTES.login
  ) {
    return APP_ROUTES.dashboard;
  }
  return from;
}

export function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { status, login } = useAuth();
  const { preference, resolvedTheme, cyclePreference } = useThemePreference();
  const [submitError, setSubmitError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: "", password: "" },
  });

  const redirectTarget = getSafeReturnPath(location.state);

  if (status === "authenticated") {
    return <Navigate to={redirectTarget} replace />;
  }

  const onSubmit = async (values: LoginFormValues) => {
    setSubmitError(null);
    try {
      await login(values.email, values.password);
      navigate(redirectTarget, { replace: true });
    } catch (error) {
      const mapped = mapApiError(error);
      if (mapped.kind === "forbidden") {
        setSubmitError(
          "Your sign-in request could not be verified (CSRF protection). Please refresh the page and try again.",
        );
      } else {
        setSubmitError(mapped.message);
      }
    }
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
                Manage Hospital
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Sign in to manage authorized organizations and control-plane operations.
              </Typography>
            </Stack>

            {submitError ? (
              <Alert severity="error" role="alert">
                {submitError}
              </Alert>
            ) : null}

            <Box
              component="form"
              onSubmit={(event) => void handleSubmit(onSubmit)(event)}
              noValidate
              aria-label="Sign-in form"
            >
              <Stack spacing={2}>
                <TextField
                  id="login-email"
                  label="Email address"
                  type="email"
                  autoComplete="username"
                  fullWidth
                  disabled={isSubmitting}
                  error={Boolean(errors.email)}
                  helperText={errors.email?.message}
                  {...register("email")}
                />
                <TextField
                  id="login-password"
                  label="Password"
                  type="password"
                  autoComplete="current-password"
                  fullWidth
                  disabled={isSubmitting}
                  error={Boolean(errors.password)}
                  helperText={errors.password?.message}
                  {...register("password")}
                />
                <Button
                  variant="contained"
                  size="large"
                  disabled={isSubmitting}
                  fullWidth
                  type="submit"
                  startIcon={isSubmitting ? <CircularProgress size={16} color="inherit" /> : null}
                >
                  {isSubmitting ? "Signing in…" : "Sign in"}
                </Button>
              </Stack>
            </Box>

            <Typography variant="caption" color="text.secondary" textAlign="center">
              Browser sessions use server-managed httpOnly cookies. Session tokens are never stored
              in browser JavaScript storage.
            </Typography>
          </Stack>
        </CardContent>
      </Card>
    </Box>
  );
}
