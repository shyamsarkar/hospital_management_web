import { PageContainer } from "@/app/layout/PageContainer";
import { PageHeader } from "@/app/layout/PageHeader";
import { APP_ROUTES } from "@/app/router/routeConfig";
import { RolesPermissionsFeature } from "@/features/roles/RolesPermissionsFeature";

export function RolesPermissionsPage() {
  return (
    <PageContainer>
      <PageHeader
        title="Roles & Permissions"
        subtitle="Inspect role definitions, grouped permissions, and custom role UI previews."
        breadcrumbs={[
          { label: "Home", to: APP_ROUTES.dashboard },
          { label: "Roles & Permissions" },
        ]}
      />
      <RolesPermissionsFeature />
    </PageContainer>
  );
}
