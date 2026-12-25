import { Button } from "@mui/material";
import HistoryEduOutlinedIcon from "@mui/icons-material/HistoryEduOutlined";
import { Link as RouterLink } from "react-router-dom";
import { PageContainer } from "@/app/layout/PageContainer";
import { PageHeader } from "@/app/layout/PageHeader";
import { APP_ROUTES } from "@/app/router/routeConfig";
import { ReportsFeature } from "@/features/reports/ReportsFeature";

export function ReportsPage() {
  return (
    <PageContainer>
      <PageHeader
        title="Reports"
        subtitle="Administrative summaries for hospitals, users, devices, and synchronization."
        breadcrumbs={[{ label: "Home", to: APP_ROUTES.dashboard }, { label: "Reports" }]}
        actions={
          <Button
            component={RouterLink}
            to={APP_ROUTES.auditLogs}
            variant="outlined"
            size="small"
            startIcon={<HistoryEduOutlinedIcon />}
          >
            View Audit Logs
          </Button>
        }
      />
      <ReportsFeature />
    </PageContainer>
  );
}
