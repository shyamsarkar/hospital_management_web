import { createTheme, type Theme } from "@mui/material/styles";
import {
  candidateDarkTokens,
  candidateLightTokens,
  candidateShadowTokens,
  candidateShapeTokens,
  candidateTypographyTokens,
  type ColorPaletteTokens,
} from "./tokens";

export type ResolvedThemeMode = "light" | "dark";

declare module "@mui/material/styles" {
  interface Palette {
    sidebar: {
      background: string;
      text: string;
      textMuted: string;
      activeBackground: string;
      activeAccent: string;
      hoverBackground: string;
      border: string;
    };
    tableTokens: {
      header: string;
      rowHover: string;
    };
  }
  interface PaletteOptions {
    sidebar?: {
      background: string;
      text: string;
      textMuted: string;
      activeBackground: string;
      activeAccent: string;
      hoverBackground: string;
      border: string;
    };
    tableTokens?: {
      header: string;
      rowHover: string;
    };
  }
}

export function createAppTheme(mode: ResolvedThemeMode): Theme {
  const tokens: ColorPaletteTokens = mode === "dark" ? candidateDarkTokens : candidateLightTokens;
  const cardShadow =
    mode === "dark" ? candidateShadowTokens.darkCard : candidateShadowTokens.lightCard;
  const dialogShadow =
    mode === "dark" ? candidateShadowTokens.darkDialog : candidateShadowTokens.lightDialog;

  return createTheme({
    palette: {
      mode,
      primary: {
        main: tokens.primary,
        dark: tokens.primaryHover,
        contrastText: tokens.primaryContrast,
      },
      success: {
        main: tokens.success,
      },
      error: {
        main: tokens.error,
      },
      warning: {
        main: tokens.warning,
      },
      info: {
        main: tokens.info,
      },
      background: {
        default: tokens.appBackground,
        paper: tokens.surface,
      },
      text: {
        primary: tokens.textPrimary,
        secondary: tokens.textSecondary,
        disabled: tokens.disabled,
      },
      divider: tokens.divider,
      sidebar: {
        background: tokens.sidebarBackground,
        text: tokens.sidebarText,
        textMuted: tokens.sidebarTextMuted,
        activeBackground: tokens.sidebarActiveBackground,
        activeAccent: tokens.sidebarActiveAccent,
        hoverBackground: tokens.sidebarHoverBackground,
        border: tokens.sidebarBorder,
      },
      tableTokens: {
        header: tokens.tableHeader,
        rowHover: tokens.tableRowHover,
      },
    },
    shape: {
      borderRadius: candidateShapeTokens.radiusMd,
    },
    typography: {
      fontFamily: candidateTypographyTokens.fontFamily,
      fontSize: candidateTypographyTokens.bodyPx,
      h1: {
        fontSize: `${candidateTypographyTokens.pageTitlePx}px`,
        fontWeight: 700,
        lineHeight: 1.25,
        letterSpacing: "-0.02em",
      },
      h2: {
        fontSize: `${candidateTypographyTokens.sectionTitlePx}px`,
        fontWeight: 600,
        lineHeight: 1.35,
      },
      h3: {
        fontSize: "15px",
        fontWeight: 600,
        lineHeight: 1.4,
      },
      body1: {
        fontSize: `${candidateTypographyTokens.bodyPx}px`,
        lineHeight: 1.5,
      },
      body2: {
        fontSize: `${candidateTypographyTokens.tablePx}px`,
        lineHeight: 1.5,
      },
      caption: {
        fontSize: `${candidateTypographyTokens.labelPx}px`,
        lineHeight: 1.4,
      },
      button: {
        textTransform: "none",
        fontWeight: 600,
      },
    },
    components: {
      MuiCssBaseline: {
        styleOverrides: {
          html: {
            colorScheme: mode,
          },
          body: {
            backgroundColor: tokens.appBackground,
            color: tokens.textPrimary,
            overflowX: "hidden",
          },
          "*, *::before, *::after": {
            boxSizing: "border-box",
          },
          ":focus-visible": {
            outline: `2px solid ${tokens.primary}`,
            outlineOffset: "2px",
          },
          "@media (prefers-reduced-motion: reduce)": {
            "*, *::before, *::after": {
              animationDuration: "0.01ms !important",
              animationIterationCount: "1 !important",
              transitionDuration: "0.01ms !important",
              scrollBehavior: "auto !important",
            },
          },
        },
      },
      MuiButton: {
        defaultProps: {
          disableElevation: true,
        },
        styleOverrides: {
          root: {
            borderRadius: candidateShapeTokens.radiusSm,
            "&:focus-visible": {
              boxShadow: tokens.focusRing,
            },
          },
        },
      },
      MuiCard: {
        styleOverrides: {
          root: {
            borderRadius: candidateShapeTokens.radiusMd,
            border: `1px solid ${tokens.border}`,
            boxShadow: cardShadow,
            backgroundImage: "none",
          },
        },
      },
      MuiPaper: {
        styleOverrides: {
          root: {
            backgroundImage: "none",
          },
        },
      },
      MuiDialog: {
        styleOverrides: {
          paper: {
            borderRadius: candidateShapeTokens.radiusLg,
            boxShadow: dialogShadow,
            backgroundColor: tokens.elevated,
            border: `1px solid ${tokens.border}`,
          },
        },
      },
      MuiTableHead: {
        styleOverrides: {
          root: {
            backgroundColor: tokens.tableHeader,
          },
        },
      },
      MuiChip: {
        styleOverrides: {
          root: {
            borderRadius: candidateShapeTokens.radiusSm,
            fontWeight: 500,
          },
        },
      },
      MuiAlert: {
        styleOverrides: {
          root: {
            borderRadius: candidateShapeTokens.radiusSm,
          },
        },
      },
    },
  });
}
