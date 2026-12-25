import { PageContainer } from "@/app/layout/PageContainer";
import { PageHeader } from "@/app/layout/PageHeader";
import { APP_ROUTES } from "@/app/router/routeConfig";
import { SynchronizationFeature } from "@/features/synchronization/SynchronizationFeature";

export function SynchronizationPage() {
  return (
    <PageContainer>
      <PageHeader
        title="Synchronization"
        subtitle="Read-only preview of desktop synchronization status, device detail, and history."
        breadcrumbs={[{ label: "Home", to: APP_ROUTES.dashboard }, { label: "Synchronization" }]}
      />
      <SynchronizationFeature />
    </PageContainer>
  );
}
