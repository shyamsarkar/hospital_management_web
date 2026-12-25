import { PageContainer } from "@/app/layout/PageContainer";
import { PageHeader } from "@/app/layout/PageHeader";
import { APP_ROUTES } from "@/app/router/routeConfig";
import { DevicesFeature } from "@/features/devices/DevicesFeature";

export function DevicesPage() {
  return (
    <PageContainer>
      <PageHeader
        title="Devices"
        subtitle="View registered desktop devices, hospital association, sync state, and revocation preview."
        breadcrumbs={[{ label: "Home", to: APP_ROUTES.dashboard }, { label: "Devices" }]}
      />
      <DevicesFeature />
    </PageContainer>
  );
}
