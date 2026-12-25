import type { ReactElement } from "react";
import { render, type RenderOptions } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { QueryClientProvider } from "@tanstack/react-query";
import { ThemeProvider, type ThemePreference } from "@/app/providers/ThemeProvider";
import { NotificationProvider } from "@/app/providers/NotificationProvider";
import { createQueryClient } from "@/api/queryClient";

export interface CustomRenderOptions extends Omit<RenderOptions, "wrapper"> {
  initialEntries?: string[];
  initialThemePreference?: ThemePreference;
}

export function renderWithProviders(
  ui: ReactElement,
  {
    initialEntries = ["/dashboard"],
    initialThemePreference = "light",
    ...renderOptions
  }: CustomRenderOptions = {},
) {
  const testQueryClient = createQueryClient();

  function Wrapper({ children }: { children: React.ReactNode }) {
    return (
      <QueryClientProvider client={testQueryClient}>
        <ThemeProvider initialPreference={initialThemePreference}>
          <NotificationProvider>
            <MemoryRouter initialEntries={initialEntries}>{children}</MemoryRouter>
          </NotificationProvider>
        </ThemeProvider>
      </QueryClientProvider>
    );
  }

  return render(ui, { wrapper: Wrapper, ...renderOptions });
}
