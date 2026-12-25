import { Card, CardContent, Grid, Stack, Typography } from "@mui/material";
import { PageContainer } from "@/app/layout/PageContainer";
import { PageHeader } from "@/app/layout/PageHeader";
import { APP_ROUTES } from "@/app/router/routeConfig";
import { EmptyState } from "@/components/EmptyState";
import { MockDataBanner } from "@/components/MockDataBanner";
import { ModuleScaffoldCard } from "@/components/ModuleScaffoldCard";
import { appConfig } from "@/lib/config";
import { SYNTHETIC_DASHBOARD_METRICS } from "@/mocks/fixtures";
import AssessmentOutlinedIcon from "@mui/icons-material/AssessmentOutlined";

export function DashboardPage() {
  return (
    <PageContainer>
      <PageHeader
        title="Dashboard"
        subtitle="Control-plane overview for authorized tenant and platform administrators."
        breadcrumbs={[{ label: "Home", to: APP_ROUTES.dashboard }, { label: "Dashboard" }]}
      />

      <Stack spacing={3}>
        {appConfig.enableSyntheticFixtures ? (
          <>
            <MockDataBanner />
            <Grid container spacing={2}>
              {SYNTHETIC_DASHBOARD_METRICS.map((metric) => (
                <Grid key={metric.id} size={{ xs: 12, sm: 6, lg: 3 }}>
                  <Card>
                    <CardContent>
                      <Typography variant="caption" color="text.secondary">
                        {metric.label}
                      </Typography>
                      <Typography variant="h1" component="p" sx={{ my: 1 }}>
                        {metric.placeholderValue}
                      </Typography>
                      <Typography variant="caption" color="text.secondary">
                        {metric.note}
                      </Typography>
                    </CardContent>
                  </Card>
                </Grid>
              ))}
            </Grid>
          </>
        ) : (
          <EmptyState
            icon={<AssessmentOutlinedIcon />}
            title="No live metrics available yet"
            description="Dashboard statistics, synchronization health summaries, and recent control-plane activity will appear here once approved Rails aggregate endpoints are connected. No mock metrics are presented as live data."
          />
        )}

        <ModuleScaffoldCard
          statusLabel="Route scaffold"
          phaseLabel="Phase 4 — Backend-dependent"
          purpose="Summarize authorized hospital/tenant, membership, device, and synchronization operations from real backend data with explicit as-of timestamps and scope."
          plannedCapabilities={[
            "Tenant/facility, membership, and device overview metrics",
            "Synchronization lag and conflict summary widgets",
            "Recent control-plane activity summary",
            "Accessible charts with text/tabular alternatives",
          ]}
          contractDependencies={[
            "Dedicated aggregate dashboard API schema (currently unspecified)",
            "Proposed candidate sources: GET /api/v1/devices, /sync/status, /backup_health, /audit_logs",
            "Approved aggregation definitions, periods, and timezone display policy",
          ]}
          notes="Clinical workflows (patients, consultations, prescriptions, IPD, pharmacy, lab) remain in the separate Tauri desktop application."
        />
      </Stack>
    </PageContainer>
  );
}
