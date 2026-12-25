import { act, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import {
  THEME_STORAGE_KEY,
  ThemeProvider,
  useThemePreference,
} from "@/app/providers/ThemeProvider";

function ThemeProbe() {
  const { preference, resolvedTheme, setPreference } = useThemePreference();
  return (
    <div>
      <span data-testid="pref">{preference}</span>
      <span data-testid="resolved">{resolvedTheme}</span>
      <button type="button" onClick={() => setPreference("light")}>
        Set Light
      </button>
      <button type="button" onClick={() => setPreference("dark")}>
        Set Dark
      </button>
      <button type="button" onClick={() => setPreference("system")}>
        Set System
      </button>
    </div>
  );
}

describe("ThemeProvider", () => {
  it("switches between light, dark, and system preferences and updates document attribute", async () => {
    const user = userEvent.setup();
    render(
      <ThemeProvider initialPreference="light">
        <ThemeProbe />
      </ThemeProvider>,
    );

    expect(screen.getByTestId("pref")).toHaveTextContent("light");
    expect(screen.getByTestId("resolved")).toHaveTextContent("light");
    expect(document.documentElement.getAttribute("data-theme")).toBe("light");

    await user.click(screen.getByRole("button", { name: "Set Dark" }));
    expect(screen.getByTestId("pref")).toHaveTextContent("dark");
    expect(screen.getByTestId("resolved")).toHaveTextContent("dark");
    expect(document.documentElement.getAttribute("data-theme")).toBe("dark");
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe("dark");
  });

  it("reacts to live OS color-scheme changes while in system mode", () => {
    type Listener = (event: MediaQueryListEvent) => void;
    const listeners = new Set<Listener>();
    let darkMatches = false;

    const matchMediaMock = vi.fn().mockImplementation((query: string) => ({
      matches: darkMatches,
      media: query,
      onchange: null,
      addListener: () => {},
      removeListener: () => {},
      addEventListener: (_event: string, listener: Listener) => {
        listeners.add(listener);
      },
      removeEventListener: (_event: string, listener: Listener) => {
        listeners.delete(listener);
      },
      dispatchEvent: () => false,
    }));

    Object.defineProperty(window, "matchMedia", {
      writable: true,
      configurable: true,
      value: matchMediaMock,
    });

    render(
      <ThemeProvider initialPreference="system">
        <ThemeProbe />
      </ThemeProvider>,
    );

    expect(screen.getByTestId("resolved")).toHaveTextContent("light");

    act(() => {
      darkMatches = true;
      for (const listener of listeners) {
        listener({ matches: true } as MediaQueryListEvent);
      }
    });

    expect(screen.getByTestId("resolved")).toHaveTextContent("dark");
    expect(document.documentElement.getAttribute("data-theme")).toBe("dark");
  });
});
