import {
  Card,
  CardContent,
  Divider,
  Stack,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
} from "@mui/material";
import LightModeOutlinedIcon from "@mui/icons-material/LightModeOutlined";
import DarkModeOutlinedIcon from "@mui/icons-material/DarkModeOutlined";
import SettingsBrightnessOutlinedIcon from "@mui/icons-material/SettingsBrightnessOutlined";
import { PageContainer } from "@/app/layout/PageContainer";
import { PageHeader } from "@/app/layout/PageHeader";
import { APP_ROUTES } from "@/app/router/routeConfig";
import { useThemePreference, type ThemePreference } from "@/app/providers/ThemeProvider";
import { ModuleScaffoldCard } from "@/components/ModuleScaffoldCard";

export function SettingsPage() {
  const { preference, resolvedTheme, setPreference } = useThemePreference();

  const handleThemeChange = (
    _event: React.MouseEvent<HTMLElement>,
    value: ThemePreference | null,
  ) => {
    if (value) {
      setPreference(value);
    }
  };

  return (
    <PageContainer>
      <PageHeader
        title="Settings"
        subtitle="Manage local display preferences and authorized organization configuration."
        breadcrumbs={[{ label: "Home", to: APP_ROUTES.dashboard }, { label: "Settings" }]}
      />

      <Stack spacing={3}>
        <Card>
          <CardContent sx={{ p: { xs: 2, sm: 3 } }}>
            <Stack spacing={2}>
              <div>
                <Typography variant="h2" component="h2">
                  Appearance
                </Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                  Choose light, dark, or system theme. Only this non-sensitive display preference is
                  stored locally. Currently active: <strong>{resolvedTheme}</strong>.
                </Typography>
              </div>

              <Divider />

              <ToggleButtonGroup
                value={preference}
                exclusive
                onChange={handleThemeChange}
                aria-label="Theme mode"
                color="primary"
                size="small"
                sx={{ flexWrap: "wrap" }}
              >
                <ToggleButton value="light" aria-label="Light theme">
                  <LightModeOutlinedIcon fontSize="small" sx={{ mr: 1 }} />
                  Light
                </ToggleButton>
                <ToggleButton value="dark" aria-label="Dark theme">
                  <DarkModeOutlinedIcon fontSize="small" sx={{ mr: 1 }} />
                  Dark
                </ToggleButton>
                <ToggleButton value="system" aria-label="System theme">
                  <SettingsBrightnessOutlinedIcon fontSize="small" sx={{ mr: 1 }} />
                  System
                </ToggleButton>
              </ToggleButtonGroup>

              <Typography variant="caption" color="text.secondary">
                Color tokens are provisional candidates inspired by Princess Computer source and
                await final owner approval.
              </Typography>
            </Stack>
          </CardContent>
        </Card>

        <ModuleScaffoldCard
          statusLabel="Partial scaffold"
          phaseLabel="Phase 7 — Org/profile settings backend-dependent"
          purpose="Provide local display preferences immediately while deferring profile edits and tenant/organization settings until Rails schemas are approved."
          plannedCapabilities={[
            "Light, dark, and system theme switching (implemented locally)",
            "User profile view and authorized updates (pending contract)",
            "Organization/tenant settings editor with validation (pending contract)",
          ]}
          contractDependencies={[
            "Proposed (unverified): GET/PATCH /api/v1/tenant and /tenant/settings",
            "Missing contract: profile mutation and preference persistence schemas",
          ]}
        />
      </Stack>
    </PageContainer>
  );
}
