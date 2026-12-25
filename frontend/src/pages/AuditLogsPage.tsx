import { PageContainer } from "@/app/layout/PageContainer";
import { PageHeader } from "@/app/layout/PageHeader";
import { APP_ROUTES } from "@/app/router/routeConfig";
import { AuditLogsFeature } from "@/features/audit/AuditLogsFeature";

export function AuditLogsPage() {
  return (
    <PageContainer>
      <PageHeader
        title="Audit Logs"
        subtitle="Read-only Rails control-plane activity. Desktop clinical events are not included."
        breadcrumbs={[{ label: "Home", to: APP_ROUTES.dashboard }, { label: "Audit Logs" }]}
      />
      <AuditLogsFeature />
    </PageContainer>
  );
}
