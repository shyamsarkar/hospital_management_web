import { useNavigate } from "react-router-dom";
import SearchOffOutlinedIcon from "@mui/icons-material/SearchOffOutlined";
import { PageContainer } from "@/app/layout/PageContainer";
import { PageHeader } from "@/app/layout/PageHeader";
import { APP_ROUTES } from "@/app/router/routeConfig";
import { EmptyState } from "@/components/EmptyState";

export function NotFoundPage() {
  const navigate = useNavigate();

  return (
    <PageContainer>
      <PageHeader
        title="Page not found"
        breadcrumbs={[{ label: "Home", to: APP_ROUTES.dashboard }, { label: "Not Found" }]}
      />
      <EmptyState
        icon={<SearchOffOutlinedIcon />}
        title="This route does not exist"
        description="The address you opened is not part of the Manage Hospital portal shell."
        actionLabel="Go to Dashboard"
        onAction={() => navigate(APP_ROUTES.dashboard)}
      />
    </PageContainer>
  );
}
