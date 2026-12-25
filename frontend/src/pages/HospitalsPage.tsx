import { PageContainer } from "@/app/layout/PageContainer";
import { PageHeader } from "@/app/layout/PageHeader";
import { APP_ROUTES } from "@/app/router/routeConfig";
import { HospitalsFeature } from "@/features/hospitals/HospitalsFeature";

export function HospitalsPage() {
  return (
    <PageContainer>
      <PageHeader
        title="Hospitals"
        subtitle="Manage tenant/hospital identity, facilities, and account status."
        breadcrumbs={[{ label: "Home", to: APP_ROUTES.dashboard }, { label: "Hospitals" }]}
      />
      <HospitalsFeature />
    </PageContainer>
  );
}
