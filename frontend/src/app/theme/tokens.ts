/**
 * Design tokens — PROVISIONAL CANDIDATES PENDING OWNER APPROVAL.
 *
 * Status:
 * - `../hospital_management/docs/ui-theme-reuse.md` was NOT present locally at
 *   implementation time.
 * - Candidate values below were inspected directly from the local Princess
 *   Computer desktop source (`../princess_computer/desktop/src/App.css`).
 * - These values are intentionally isolated in this single module so they can
 *   be adjusted or replaced once the product owner formally approves the final
 *   web design tokens.
 * - They are NOT claimed as approved final brand colors.
 */

export interface ColorPaletteTokens {
  appBackground: string;
  sidebarBackground: string;
  sidebarText: string;
  sidebarTextMuted: string;
  sidebarActiveBackground: string;
  sidebarActiveAccent: string;
  sidebarHoverBackground: string;
  sidebarBorder: string;
  surface: string;
  elevated: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  border: string;
  borderStrong: string;
  divider: string;
  primary: string;
  primaryHover: string;
  primaryContrast: string;
  primaryLight: string;
  success: string;
  successBackground: string;
  successBorder: string;
  error: string;
  errorBackground: string;
  errorBorder: string;
  warning: string;
  warningBackground: string;
  warningBorder: string;
  info: string;
  infoBackground: string;
  infoBorder: string;
  tableHeader: string;
  tableRowHover: string;
  focusRing: string;
  disabled: string;
}

export const candidateLightTokens: ColorPaletteTokens = {
  appBackground: "#f0f2f7",
  sidebarBackground: "#1b1f3b",
  sidebarText: "#e2e4f0",
  sidebarTextMuted: "#9195b0",
  sidebarActiveBackground: "rgba(99, 102, 241, 0.2)",
  sidebarActiveAccent: "#818cf8",
  sidebarHoverBackground: "rgba(255, 255, 255, 0.07)",
  sidebarBorder: "rgba(255, 255, 255, 0.08)",
  surface: "#ffffff",
  elevated: "#ffffff",
  textPrimary: "#1a1d2e",
  textSecondary: "#4a5068",
  textMuted: "#6b7280",
  border: "#e5e7eb",
  borderStrong: "#d1d5db",
  divider: "#e5e7eb",
  primary: "#6366f1",
  primaryHover: "#4f46e5",
  primaryContrast: "#ffffff",
  primaryLight: "rgba(99, 102, 241, 0.08)",
  success: "#059669",
  successBackground: "#ecfdf5",
  successBorder: "#a7f3d0",
  error: "#dc2626",
  errorBackground: "#fef2f2",
  errorBorder: "#fecaca",
  warning: "#d97706",
  warningBackground: "#fffbeb",
  warningBorder: "#fde68a",
  info: "#2563eb",
  infoBackground: "#eff6ff",
  infoBorder: "#bfdbfe",
  tableHeader: "#f8f9fb",
  tableRowHover: "#f5f6fa",
  focusRing: "0 0 0 3px rgba(99, 102, 241, 0.15)",
  disabled: "#9ca3af",
};

export const candidateDarkTokens: ColorPaletteTokens = {
  appBackground: "#0f1117",
  sidebarBackground: "#0a0c14",
  sidebarText: "#eaecf5",
  sidebarTextMuted: "#787e9b",
  sidebarActiveBackground: "rgba(129, 140, 248, 0.15)",
  sidebarActiveAccent: "#a5b4fc",
  sidebarHoverBackground: "rgba(255, 255, 255, 0.05)",
  sidebarBorder: "rgba(255, 255, 255, 0.06)",
  surface: "#1a1d2e",
  elevated: "#242840",
  textPrimary: "#eaecf5",
  textSecondary: "#a8adc4",
  textMuted: "#787e9b",
  border: "#2a2e42",
  borderStrong: "#383d58",
  divider: "#2a2e42",
  primary: "#818cf8",
  primaryHover: "#a5b4fc",
  primaryContrast: "#0f1117",
  primaryLight: "rgba(129, 140, 248, 0.12)",
  success: "#34d399",
  successBackground: "rgba(52, 211, 153, 0.1)",
  successBorder: "rgba(52, 211, 153, 0.25)",
  error: "#f87171",
  errorBackground: "rgba(248, 113, 113, 0.1)",
  errorBorder: "rgba(248, 113, 113, 0.25)",
  warning: "#fbbf24",
  warningBackground: "rgba(251, 191, 36, 0.1)",
  warningBorder: "rgba(251, 191, 36, 0.25)",
  info: "#60a5fa",
  infoBackground: "rgba(96, 165, 250, 0.1)",
  infoBorder: "rgba(96, 165, 250, 0.25)",
  tableHeader: "#1e2135",
  tableRowHover: "rgba(255, 255, 255, 0.03)",
  focusRing: "0 0 0 3px rgba(129, 140, 248, 0.25)",
  disabled: "#4b5068",
};

export type SidebarPosition = "left" | "right";

export const candidateLayoutTokens = {
  /**
   * Provisional web sidebar side — NOT yet approved by the product owner.
   * Change this single value (or pass `sidebarPosition` to `AppLayout`) to flip
   * navigation placement without rewriting layout components.
   */
  sidebarPosition: "left" as SidebarPosition,
  /** Provisional web sidebar width. */
  sidebarWidth: 260,
  /** Provisional collapsed desktop sidebar width. */
  sidebarCollapsedWidth: 72,
  /** Provisional header height. */
  headerHeight: 64,
} as const;

export const candidateShapeTokens = {
  radiusSm: 6,
  radiusMd: 10,
  radiusLg: 14,
  radiusPill: 999,
} as const;

export const candidateTypographyTokens = {
  // System fallback avoids unapproved external font requests until font loading is approved.
  fontFamily: "'Inter', system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif",
  pageTitlePx: 24,
  sectionTitlePx: 17,
  bodyPx: 14,
  tablePx: 13,
  labelPx: 12,
} as const;

export const candidateShadowTokens = {
  lightCard: "0 1px 3px rgba(15, 23, 42, 0.06), 0 1px 2px rgba(15, 23, 42, 0.04)",
  darkCard: "0 1px 3px rgba(0, 0, 0, 0.3), 0 1px 2px rgba(0, 0, 0, 0.2)",
  lightDialog: "0 20px 50px rgba(15, 23, 42, 0.2)",
  darkDialog: "0 20px 50px rgba(0, 0, 0, 0.5)",
} as const;
