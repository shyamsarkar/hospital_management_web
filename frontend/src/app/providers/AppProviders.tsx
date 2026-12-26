import type { ReactNode } from "react";
import { QueryClientProvider } from "@tanstack/react-query";
import { ThemeProvider, type ThemePreference } from "./ThemeProvider";
import { NotificationProvider } from "./NotificationProvider";
import { AuthProvider } from "./AuthProvider";
import { queryClient } from "@/api/queryClient";

export interface AppProvidersProps {
  children: ReactNode;
  initialThemePreference?: ThemePreference;
}

export function AppProviders({ children, initialThemePreference }: AppProvidersProps) {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider initialPreference={initialThemePreference}>
        <NotificationProvider>
          <AuthProvider>{children}</AuthProvider>
        </NotificationProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
}
