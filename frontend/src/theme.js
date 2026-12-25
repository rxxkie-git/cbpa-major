import { createTheme } from "@mui/material/styles";

// Monochrome gray / black / white design system aligned with AgentGate.
const getTheme = (mode = "light") => {
  const isLight = mode === "light";
  const ink = isLight ? "#18181b" : "#fafafa";
  const muted = isLight ? "#52525b" : "#a1a1aa";
  const bg = isLight ? "#ececef" : "#0e0e10";
  const surface = isLight ? "#f5f5f6" : "#19191b";
  const raised = isLight ? "#ffffff" : "#2c2c30";
  const border = isLight ? "rgba(0, 0, 0, 0.08)" : "rgba(255, 255, 255, 0.08)";

  return createTheme({
    palette: {
      mode,
      primary: {
        main: ink,
        contrastText: isLight ? "#fafafa" : "#18181b",
      },
      secondary: {
        main: muted,
        contrastText: ink,
      },
      success: {
        main: "#149766",
      },
      warning: {
        main: "#ffbf4a",
      },
      error: {
        main: "#df554e",
      },
      background: {
        default: bg,
        paper: surface,
      },
      text: {
        primary: ink,
        secondary: muted,
      },
      divider: border,
    },
    shape: {
      borderRadius: 18,
    },
    typography: {
      fontFamily: '"Manrope", sans-serif',
      h1: { fontFamily: '"Space Grotesk", sans-serif', fontWeight: 700, letterSpacing: "-0.025em" },
      h2: { fontFamily: '"Space Grotesk", sans-serif', fontWeight: 700, letterSpacing: "-0.025em" },
      h3: { fontFamily: '"Space Grotesk", sans-serif', fontWeight: 700, letterSpacing: "-0.02em" },
      h4: { fontFamily: '"Space Grotesk", sans-serif', fontWeight: 700, letterSpacing: "-0.02em" },
      h5: { fontFamily: '"Space Grotesk", sans-serif', fontWeight: 700, letterSpacing: "-0.015em" },
      h6: { fontFamily: '"Space Grotesk", sans-serif', fontWeight: 700, letterSpacing: "-0.015em" },
      button: {
        fontWeight: 600,
        textTransform: "none",
        letterSpacing: "-0.015em",
      },
    },
    components: {
      MuiCssBaseline: {
        styleOverrides: {
          body: {
            backgroundColor: bg,
            color: ink,
            colorScheme: mode,
          },
        },
      },
      MuiPaper: {
        styleOverrides: {
          root: {
            backgroundImage: "none",
            backgroundColor: surface,
            borderRadius: 22,
            border: `1px solid ${border}`,
            boxShadow: isLight
              ? "0 2px 3px rgba(0, 0, 0, 0.04), 0 10px 24px -10px rgba(0, 0, 0, 0.14)"
              : "0 2px 3px rgba(0, 0, 0, 0.18), 0 12px 28px -12px rgba(0, 0, 0, 0.45)",
          },
        },
      },
      MuiDrawer: {
        styleOverrides: {
          paper: {
            borderRight: `1px solid ${border}`,
            borderRadius: 0,
            boxShadow: "none",
          },
        },
      },
      MuiButton: {
        defaultProps: {
          disableElevation: true,
        },
        styleOverrides: {
          root: {
            borderRadius: 14,
            paddingInline: 18,
            transition: "transform 150ms ease, filter 140ms ease, background-color 180ms ease",
            "&:active": {
              transform: "scale(0.965)",
            },
          },
          contained: {
            backgroundColor: ink,
            color: isLight ? "#fafafa" : "#18181b",
            "&:hover": {
              backgroundColor: ink,
              filter: "brightness(1.09)",
            },
          },
          outlined: {
            backgroundColor: raised,
            color: ink,
            borderColor: border,
            "&:hover": {
              backgroundColor: raised,
              borderColor: isLight ? "rgba(0,0,0,0.2)" : "rgba(255,255,255,0.2)",
            },
          },
        },
      },
      MuiChip: {
        styleOverrides: {
          root: {
            fontWeight: 600,
            borderRadius: 12,
            backgroundColor: isLight ? "#e9e9eb" : "#2c2c30",
            color: ink,
          },
          outlined: {
            borderColor: border,
            backgroundColor: raised,
          },
        },
      },
      MuiTableCell: {
        styleOverrides: {
          head: {
            fontWeight: 700,
            color: ink,
          },
        },
      },
      MuiTooltip: {
        styleOverrides: {
          tooltip: {
            backgroundColor: isLight ? "#18181b" : "#2c2c30",
            color: "#fafafa",
            border: `1px solid ${border}`,
            borderRadius: 12,
          },
        },
      },
    },
  });
};

export default getTheme;
