import { PageContainer } from "@/app/layout/PageContainer";
import { PageHeader } from "@/app/layout/PageHeader";
import { APP_ROUTES } from "@/app/router/routeConfig";
import { UsersFeature } from "@/features/users/UsersFeature";

export function UsersPage() {
  return (
    <PageContainer>
      <PageHeader
        title="Users"
        subtitle="Manage portal user accounts, hospital memberships, and account status."
        breadcrumbs={[{ label: "Home", to: APP_ROUTES.dashboard }, { label: "Users" }]}
      />
      <UsersFeature />
    </PageContainer>
  );
}
