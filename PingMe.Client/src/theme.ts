import { createTheme, type Theme } from "@mui/material/styles";

export type ThemeKey =
  | "terracotta"
  | "sage"
  | "navy"
  | "espresso"
  | "ink"
  | "graphite"
  | "plum";

export interface ThemeDefinition {
  id: ThemeKey;
  name: string;
  subtitle: string;
  feel: string;
  mode: "light" | "dark";
  colors: {
    background: string;
    surface: string;
    card: string;
    primary: string;
    primaryDark: string;
    text: string;
    muted: string;
    border: string;
    success: string;
    sidebarBg?: string;
    sidebarText?: string;
    sidebarMuted?: string;
    sidebarBorder?: string;
    sidebarActiveBg?: string;
    sidebarActiveText?: string;
    sidebarHoverBg?: string;
    railBg?: string;
    railBorder?: string;
  };
}

function hexToRgb(hex: string): string {
  const h = hex.replace("#", "");
  const r = parseInt(h.substring(0, 2), 16);
  const g = parseInt(h.substring(2, 4), 16);
  const b = parseInt(h.substring(4, 6), 16);
  return `${r}, ${g}, ${b}`;
}

export const THEMES: Record<ThemeKey, ThemeDefinition> = {
  /* ══════════════════════════════════════════════════════════════
     LIGHT THEMES
     ══════════════════════════════════════════════════════════════ */

  terracotta: {
    id: "terracotta",
    name: "Editorial Terracotta",
    subtitle: "Warm, architectural & editorial",
    feel: "Sophisticated, editorial, warm, architectural",
    mode: "light",
    colors: {
      background: "#F7F5F2",
      surface: "#EDE9E3",
      card: "#FFFFFF",
      primary: "#A0502F",
      primaryDark: "#863F24",
      text: "#1B1A17",
      muted: "#6B675F",
      border: "#E2DCD3",
      success: "#4E6A51",
      sidebarBg: "#EDE9E3",
      sidebarText: "#1B1A17",
      sidebarMuted: "#6B675F",
      sidebarBorder: "#E2DCD3",
      sidebarActiveBg: "#FFFFFF",
      sidebarActiveText: "#A0502F",
      sidebarHoverBg: "rgba(27, 26, 23, 0.045)",
      railBg: "#F7F5F2",
      railBorder: "#E2DCD3",
    },
  },

  /* ──────────────────────────────────────────────────────────────
     SAGE — Enterprise-trustworthy.
     Cool gray-green neutral base with a muted sage accent. Reads
     calm, grounded, and productive — great default for teams.
     ────────────────────────────────────────────────────────────── */
  sage: {
    id: "sage",
    name: "Slate & Sage",
    subtitle: "Calm, grounded & productive",
    feel: "Enterprise, trustworthy, calm, natural",
    mode: "light",
    colors: {
      background: "#F5F6F4",
      surface: "#E8EBE6",
      card: "#FFFFFF",
      primary: "#4D6B54",
      primaryDark: "#3B5441",
      text: "#1B201C",
      muted: "#68716A",
      border: "#D9DED7",
      success: "#5C7D62",
      sidebarBg: "#E8EBE6",
      sidebarText: "#1B201C",
      sidebarMuted: "#68716A",
      sidebarBorder: "#D9DED7",
      sidebarActiveBg: "#FFFFFF",
      sidebarActiveText: "#4D6B54",
      sidebarHoverBg: "rgba(27, 32, 28, 0.045)",
      railBg: "#F5F6F4",
      railBorder: "#D9DED7",
    },
  },

  /* ──────────────────────────────────────────────────────────────
     NAVY — Classic & authoritative.
     Cool blue-gray base with a deep navy accent. Reads formal,
     corporate, and dependable without feeling cold.
     ────────────────────────────────────────────────────────────── */
  navy: {
    id: "navy",
    name: "Navy & Bone",
    subtitle: "Classic, formal & dependable",
    feel: "Corporate, authoritative, classic",
    mode: "light",
    colors: {
      background: "#F5F6F9",
      surface: "#E8ECF2",
      card: "#FFFFFF",
      primary: "#2D4269",
      primaryDark: "#1F2F4E",
      text: "#161A24",
      muted: "#5E6675",
      border: "#DBE0E9",
      success: "#4C7A62",
      sidebarBg: "#E8ECF2",
      sidebarText: "#161A24",
      sidebarMuted: "#5E6675",
      sidebarBorder: "#DBE0E9",
      sidebarActiveBg: "#FFFFFF",
      sidebarActiveText: "#2D4269",
      sidebarHoverBg: "rgba(22, 26, 36, 0.045)",
      railBg: "#F5F6F9",
      railBorder: "#DBE0E9",
    },
  },

  /* ══════════════════════════════════════════════════════════════
     DARK THEMES
     ══════════════════════════════════════════════════════════════ */

  espresso: {
    id: "espresso",
    name: "Espresso & Champagne",
    subtitle: "Luxurious, cinematic & exclusive",
    feel: "Luxurious, cinematic, exclusive",
    mode: "dark",
    colors: {
      background: "#121010",
      surface: "#1B1817",
      card: "#24201D",
      primary: "#B8955C",
      primaryDark: "#9A7B45",
      text: "#ECE6DA",
      muted: "#938B7D",
      border: "#2E2925",
      success: "#6B8762",
      sidebarBg: "#171412",
      sidebarText: "#ECE6DA",
      sidebarMuted: "#938B7D",
      sidebarBorder: "#272321",
      sidebarActiveBg: "#24201D",
      sidebarActiveText: "#B8955C",
      sidebarHoverBg: "rgba(255, 255, 255, 0.04)",
      railBg: "#121010",
      railBorder: "#272321",
    },
  },

  ink: {
    id: "ink",
    name: "Ink & Copper",
    subtitle: "Industrial, sleek & sophisticated",
    feel: "Premium, industrial, sophisticated",
    mode: "dark",
    colors: {
      background: "#0E1011",
      surface: "#171A1B",
      card: "#1F2223",
      primary: "#A3745A",
      primaryDark: "#855B44",
      text: "#E5E3DE",
      muted: "#858683",
      border: "#272B2C",
      success: "#5F7D62",
      sidebarBg: "#131617",
      sidebarText: "#E5E3DE",
      sidebarMuted: "#858683",
      sidebarBorder: "#222627",
      sidebarActiveBg: "#1F2223",
      sidebarActiveText: "#A3745A",
      sidebarHoverBg: "rgba(255, 255, 255, 0.04)",
      railBg: "#0E1011",
      railBorder: "#222627",
    },
  },

  /* ──────────────────────────────────────────────────────────────
     GRAPHITE — Neutral dark, warm accent.
     Fully neutral gray base with a warm honey-amber accent. Reads
     like a modern editor / developer tool — no color cast on
     neutrals, single warm point of interest.
     ────────────────────────────────────────────────────────────── */
  graphite: {
    id: "graphite",
    name: "Graphite & Amber",
    subtitle: "Neutral, focused & precise",
    feel: "Modern, editor-like, precise, neutral",
    mode: "dark",
    colors: {
      background: "#101113",
      surface: "#191B1E",
      card: "#212428",
      primary: "#C79458",
      primaryDark: "#A57943",
      text: "#E9E6E1",
      muted: "#8B8A87",
      border: "#292C30",
      success: "#6B8862",
      sidebarBg: "#15171A",
      sidebarText: "#E9E6E1",
      sidebarMuted: "#8B8A87",
      sidebarBorder: "#24272B",
      sidebarActiveBg: "#212428",
      sidebarActiveText: "#C79458",
      sidebarHoverBg: "rgba(255, 255, 255, 0.04)",
      railBg: "#101113",
      railBorder: "#24272B",
    },
  },

  /* ──────────────────────────────────────────────────────────────
     PLUM — Deep & refined.
     Warm-purple dark base with a soft mauve accent. Feels creative
     and editorial without being playful — good for designers and
     writers who want something distinct from the warm-browns.
     ────────────────────────────────────────────────────────────── */
  plum: {
    id: "plum",
    name: "Plum & Parchment",
    subtitle: "Deep, creative & refined",
    feel: "Creative, editorial, refined, warm-cool",
    mode: "dark",
    colors: {
      background: "#131118",
      surface: "#1D1925",
      card: "#262132",
      primary: "#A88BBB",
      primaryDark: "#8B6E9E",
      text: "#EAE5F0",
      muted: "#948CA3",
      border: "#2E2839",
      success: "#7A8E7D",
      sidebarBg: "#181521",
      sidebarText: "#EAE5F0",
      sidebarMuted: "#948CA3",
      sidebarBorder: "#282334",
      sidebarActiveBg: "#262132",
      sidebarActiveText: "#A88BBB",
      sidebarHoverBg: "rgba(255, 255, 255, 0.04)",
      railBg: "#131118",
      railBorder: "#282334",
    },
  },
};

export function applyThemeVariables(themeKey: ThemeKey) {
  const t = THEMES[themeKey] || THEMES.terracotta;
  const root = document.documentElement;

  root.style.setProperty("--theme-bg", t.colors.background);
  root.style.setProperty("--theme-surface", t.colors.surface);
  root.style.setProperty("--theme-card", t.colors.card);
  root.style.setProperty("--theme-primary", t.colors.primary);
  root.style.setProperty("--theme-primary-dark", t.colors.primaryDark);
  root.style.setProperty("--theme-text", t.colors.text);
  root.style.setProperty("--theme-muted", t.colors.muted);
  root.style.setProperty("--theme-border", t.colors.border);
  root.style.setProperty("--theme-success", t.colors.success);

  root.style.setProperty("--theme-primary-rgb", hexToRgb(t.colors.primary));
  root.style.setProperty("--theme-text-rgb", hexToRgb(t.colors.text));

  const sidebarBg = t.colors.sidebarBg || t.colors.surface;
  const sidebarText = t.colors.sidebarText || t.colors.text;
  const sidebarMuted = t.colors.sidebarMuted || t.colors.muted;
  const sidebarBorder = t.colors.sidebarBorder || t.colors.border;
  const sidebarActiveBg = t.colors.sidebarActiveBg || t.colors.card;
  const sidebarActiveText = t.colors.sidebarActiveText || t.colors.primary;
  const sidebarHoverBg =
    t.colors.sidebarHoverBg ||
    (t.mode === "dark" ? "rgba(255, 255, 255, 0.05)" : "rgba(0, 0, 0, 0.04)");
  const railBg = t.colors.railBg || t.colors.background;
  const railBorder = t.colors.railBorder || t.colors.border;

  root.style.setProperty("--theme-sidebar-bg", sidebarBg);
  root.style.setProperty("--theme-sidebar-text", sidebarText);
  root.style.setProperty("--theme-sidebar-muted", sidebarMuted);
  root.style.setProperty("--theme-sidebar-border", sidebarBorder);
  root.style.setProperty("--theme-sidebar-active-bg", sidebarActiveBg);
  root.style.setProperty("--theme-sidebar-active-text", sidebarActiveText);
  root.style.setProperty("--theme-sidebar-hover-bg", sidebarHoverBg);
  root.style.setProperty("--theme-rail-bg", railBg);
  root.style.setProperty("--theme-rail-border", railBorder);

  if (t.mode === "dark") {
    root.classList.add("dark");
  } else {
    root.classList.remove("dark");
  }
  root.setAttribute("data-theme-key", themeKey);
}

export function getMuiTheme(themeKey: ThemeKey): Theme {
  const t = THEMES[themeKey] || THEMES.terracotta;
  const isDark = t.mode === "dark";

  const onPrimary = isDark ? "#14110F" : "#FFFFFF";

  const overlay = {
    hover: isDark ? "rgba(255, 255, 255, 0.045)" : "rgba(27, 26, 23, 0.035)",
    selected: isDark ? "rgba(255, 255, 255, 0.08)" : "rgba(27, 26, 23, 0.06)",
    focus: isDark ? "rgba(255, 255, 255, 0.10)" : "rgba(27, 26, 23, 0.08)",
    disabled: isDark ? "rgba(255, 255, 255, 0.28)" : "rgba(27, 26, 23, 0.30)",
    backdrop: isDark ? "rgba(0, 0, 0, 0.65)" : "rgba(27, 26, 23, 0.35)",
  };

  const primaryRgb = hexToRgb(t.colors.primary);
  const textRgb = hexToRgb(t.colors.text);

  const shadow = {
    sm: isDark
      ? "0 1px 2px rgba(0, 0, 0, 0.40)"
      : "0 1px 2px rgba(27, 26, 23, 0.06)",
    md: isDark
      ? "0 8px 20px -6px rgba(0, 0, 0, 0.55)"
      : "0 8px 20px -6px rgba(27, 26, 23, 0.10)",
    lg: isDark
      ? "0 20px 40px -12px rgba(0, 0, 0, 0.70)"
      : "0 20px 40px -12px rgba(27, 26, 23, 0.16)",
    xl: isDark
      ? "0 28px 56px -16px rgba(0, 0, 0, 0.80)"
      : "0 28px 56px -16px rgba(27, 26, 23, 0.22)",
  };

  return createTheme({
    palette: {
      mode: t.mode,
      primary: {
        main: t.colors.primary,
        dark: t.colors.primaryDark,
        contrastText: onPrimary,
      },
      secondary: {
        main: t.colors.muted,
      },
      background: {
        default: t.colors.background,
        paper: t.colors.card,
      },
      text: {
        primary: t.colors.text,
        secondary: t.colors.muted,
        disabled: isDark ? "#55514B" : "#A8A399",
      },
      divider: t.colors.border,
      success: { main: t.colors.success },
      info: { main: isDark ? "#7A93B5" : "#4B6A8C" },
      warning: { main: isDark ? "#C99A5B" : "#A9761D" },
      error: { main: isDark ? "#C2705F" : "#A93E2E" },
      action: {
        hover: overlay.hover,
        selected: overlay.selected,
        focus: overlay.focus,
        disabled: overlay.disabled,
        disabledBackground: isDark
          ? "rgba(255,255,255,0.06)"
          : "rgba(27,26,23,0.06)",
        active: isDark ? "rgba(255,255,255,0.14)" : "rgba(27,26,23,0.12)",
      },
    },
    typography: {
      fontFamily: [
        "Inter",
        "-apple-system",
        "BlinkMacSystemFont",
        '"Segoe UI"',
        "Roboto",
        '"Helvetica Neue"',
        "Arial",
        "sans-serif",
      ].join(","),
      h1: { fontWeight: 700, letterSpacing: "-0.022em" },
      h2: { fontWeight: 700, letterSpacing: "-0.02em" },
      h3: { fontWeight: 600, letterSpacing: "-0.015em" },
      h4: { fontWeight: 600, letterSpacing: "-0.012em" },
      h5: { fontWeight: 600, letterSpacing: "-0.008em" },
      h6: { fontWeight: 600, letterSpacing: "-0.006em" },
      subtitle1: { fontWeight: 500, letterSpacing: "-0.008em" },
      subtitle2: { fontWeight: 600, fontSize: "0.85rem" },
      body1: { fontSize: "0.925rem", lineHeight: 1.6 },
      body2: { fontSize: "0.85rem", lineHeight: 1.55 },
      caption: { fontSize: "0.75rem", letterSpacing: "0.012em" },
      button: {
        textTransform: "none",
        fontWeight: 600,
        letterSpacing: "-0.005em",
      },
    },
    shape: { borderRadius: 8 },
    components: {
      MuiCssBaseline: {
        styleOverrides: {
          body: {
            backgroundColor: t.colors.background,
            color: t.colors.text,
          },
        },
      },
      MuiButton: {
        defaultProps: { disableElevation: true },
        styleOverrides: {
          root: {
            boxShadow: "none",
            borderRadius: 7,
            padding: "7px 15px",
            fontSize: "0.85rem",
            transition:
              "background-color 0.18s ease, border-color 0.18s ease, color 0.18s ease, transform 0.12s ease",
            "&:hover": { boxShadow: "none" },
            "&:active": { transform: "scale(0.985)" },
            "&:focus-visible": {
              outline: `2px solid rgba(${primaryRgb}, 0.45)`,
              outlineOffset: 2,
            },
          },
          contained: {
            backgroundColor: t.colors.primary,
            color: onPrimary,
            "&:hover": { backgroundColor: t.colors.primaryDark },
            "&.Mui-disabled": {
              backgroundColor: isDark ? "#3A342E" : "#C9C3B8",
              color: isDark ? "#7A736B" : "#F4F1EB",
            },
          },
          outlined: {
            borderColor: t.colors.border,
            color: t.colors.text,
            "&:hover": {
              borderColor: t.colors.muted,
              backgroundColor: overlay.hover,
            },
          },
          text: {
            "&:hover": { backgroundColor: overlay.hover },
          },
        },
      },
      MuiPaper: {
        styleOverrides: { root: { backgroundImage: "none" } },
      },
      MuiDialog: {
        styleOverrides: {
          paper: {
            backgroundImage: "none",
            borderRadius: 12,
            border: `1px solid ${t.colors.border}`,
            boxShadow: shadow.xl,
          },
        },
      },
      MuiMenu: {
        styleOverrides: {
          paper: {
            borderRadius: 9,
            border: `1px solid ${t.colors.border}`,
            boxShadow: shadow.md,
          },
        },
      },
      MuiOutlinedInput: {
        styleOverrides: {
          root: {
            borderRadius: 7,
            transition: "box-shadow 0.18s ease",
            "& .MuiOutlinedInput-notchedOutline": {
              borderColor: t.colors.border,
              transition: "border-color 0.18s ease",
            },
            "&:hover .MuiOutlinedInput-notchedOutline": {
              borderColor: t.colors.muted,
            },
            "&.Mui-focused .MuiOutlinedInput-notchedOutline": {
              borderColor: t.colors.primary,
              borderWidth: "1.5px",
            },
            "&.Mui-focused": {
              boxShadow: `0 0 0 4px rgba(${primaryRgb}, 0.14)`,
            },
          },
        },
      },
      MuiChip: {
        styleOverrides: {
          root: { borderRadius: 6, fontWeight: 500, fontSize: "0.75rem" },
        },
      },
      MuiDivider: {
        styleOverrides: { root: { borderColor: t.colors.border } },
      },
      MuiTooltip: {
        styleOverrides: {
          tooltip: {
            backgroundColor: isDark ? "#2A2521" : "#1B1A17",
            color: isDark ? "#ECE6DA" : "#F4F1EB",
            fontSize: "0.75rem",
            borderRadius: 6,
            padding: "6px 10px",
            border: isDark ? `1px solid ${t.colors.border}` : "none",
            boxShadow: shadow.sm,
          },
          arrow: { color: isDark ? "#2A2521" : "#1B1A17" },
        },
      },
      MuiListItemButton: {
        styleOverrides: {
          root: {
            borderRadius: 7,
            "&.Mui-selected": {
              backgroundColor: `rgba(${primaryRgb}, 0.10)`,
              color: t.colors.primary,
              "&:hover": {
                backgroundColor: `rgba(${primaryRgb}, 0.14)`,
              },
            },
          },
        },
      },
      MuiSkeleton: {
        styleOverrides: {
          root: {
            backgroundColor: `rgba(${textRgb}, 0.08)`,
          },
        },
      },
    },
  });
}