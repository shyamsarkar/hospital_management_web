import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { CssBaseline, ThemeProvider as MuiThemeProvider } from "@mui/material";
import { createAppTheme, type ResolvedThemeMode } from "@/app/theme/createAppTheme";

export type ThemePreference = "light" | "dark" | "system";

export interface ThemeContextValue {
  /** User-selected display preference — kept separate from the resolved theme. */
  preference: ThemePreference;
  /** Concrete MUI theme mode currently applied ("light" | "dark"). */
  resolvedTheme: ResolvedThemeMode;
  /** Updates theme preference and persists only this non-sensitive UI preference. */
  setPreference: (theme: ThemePreference) => void;
  /** Cycles light -> dark -> system for quick toggle controls. */
  cyclePreference: () => void;
}

export const THEME_STORAGE_KEY = "hms.admin.theme";
const VALID_PREFERENCES: readonly ThemePreference[] = ["light", "dark", "system"];

const ThemeContext = createContext<ThemeContextValue | null>(null);

function isThemePreference(value: string | null): value is ThemePreference {
  return value !== null && (VALID_PREFERENCES as readonly string[]).includes(value);
}

function getSystemTheme(): ResolvedThemeMode {
  if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
    return "light";
  }
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function readStoredPreference(): ThemePreference {
  try {
    const stored = window.localStorage.getItem(THEME_STORAGE_KEY);
    if (isThemePreference(stored)) {
      return stored;
    }
  } catch {
    // Storage unavailable (private mode or restricted context) — default to system.
  }
  return "system";
}

export interface ThemeProviderProps {
  children: ReactNode;
  /** Optional initial preference override for tests or isolated stories. */
  initialPreference?: ThemePreference;
}

export function ThemeProvider({ children, initialPreference }: ThemeProviderProps) {
  const [preference, setPreferenceState] = useState<ThemePreference>(
    () => initialPreference ?? readStoredPreference(),
  );
  const [systemTheme, setSystemTheme] = useState<ResolvedThemeMode>(() => getSystemTheme());

  const resolvedTheme: ResolvedThemeMode = preference === "system" ? systemTheme : preference;

  // Sync resolved theme to <html> for CSS color-scheme parity.
  useEffect(() => {
    document.documentElement.setAttribute("data-theme", resolvedTheme);
    document.documentElement.style.colorScheme = resolvedTheme;
  }, [resolvedTheme]);

  // Subscribe to OS preference changes only while in "system" mode.
  useEffect(() => {
    if (preference !== "system") {
      return;
    }
    if (typeof window === "undefined" || typeof window.matchMedia !== "function") {
      return;
    }

    const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");
    const handleChange = (event: MediaQueryListEvent) => {
      setSystemTheme(event.matches ? "dark" : "light");
    };

    mediaQuery.addEventListener("change", handleChange);
    return () => mediaQuery.removeEventListener("change", handleChange);
  }, [preference]);

  const setPreference = useCallback((next: ThemePreference) => {
    setPreferenceState(next);
    if (next === "system") {
      setSystemTheme(getSystemTheme());
    }
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, next);
    } catch {
      // Non-critical UI preference write failure; in-memory theme still updates.
    }
  }, []);

  const cyclePreference = useCallback(() => {
    const nextMap: Record<ThemePreference, ThemePreference> = {
      light: "dark",
      dark: "system",
      system: "light",
    };
    setPreference(nextMap[preference]);
  }, [preference, setPreference]);

  const muiTheme = useMemo(() => createAppTheme(resolvedTheme), [resolvedTheme]);

  const value = useMemo<ThemeContextValue>(
    () => ({ preference, resolvedTheme, setPreference, cyclePreference }),
    [preference, resolvedTheme, setPreference, cyclePreference],
  );

  return (
    <ThemeContext.Provider value={value}>
      <MuiThemeProvider theme={muiTheme}>
        <CssBaseline />
        {children}
      </MuiThemeProvider>
    </ThemeContext.Provider>
  );
}

// eslint-disable-next-line react-refresh/only-export-components
export function useThemePreference(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error("useThemePreference must be used within ThemeProvider.");
  }
  return ctx;
}
