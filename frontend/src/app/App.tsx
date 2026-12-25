import { AppProviders } from "@/app/providers/AppProviders";
import { AppRouter } from "@/app/router/AppRouter";
import { ErrorBoundary } from "@/components/ErrorBoundary";

export function App() {
  return (
    <AppProviders>
      <ErrorBoundary fallbackTitle="Application failed to initialize">
        <AppRouter />
      </ErrorBoundary>
    </AppProviders>
  );
}

export default App;
