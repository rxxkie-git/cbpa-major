import { useId } from "react";
import { alpha, Box, Stack, Typography, useTheme } from "@mui/material";

export const REUI_CHART_PALETTE = [
  "#10B981", // Emerald
  "#3B82F6", // Blue
  "#F59E0B", // Amber
  "#8B5CF6", // Violet
  "#EC4899", // Pink
  "#06B6D4", // Cyan
];

export const useReuiChartIds = () => {
  const rawId = useId();
  const safe = rawId.replace(/[^a-zA-Z0-9_-]/g, "");
  return {
    gradPrimary: `reuiGradPrimary_${safe}`,
    gradSecondary: `reuiGradSecondary_${safe}`,
    gradBar: `reuiGradBar_${safe}`,
    stripePrimary: `reuiStripePrimary_${safe}`,
    stripeSecondary: `reuiStripeSecondary_${safe}`,
    glow: `reuiGlow_${safe}`,
  };
};

/**
 * Returns gradient, stripe pattern, and glow filter elements to place inside a direct
 * `<defs>` child of any Recharts *Chart component (Recharts ignores custom wrapper components
 * around `<defs>`, so `<defs>{renderReuiChartDefs(...)}</defs>` must be used directly).
 */
export const renderReuiChartDefs = (
  ids,
  { primaryColor = "#10B981", secondaryColor = "#3B82F6" } = {}
) => {
  const defIds = ids || {
    gradPrimary: "reuiGradPrimary",
    gradSecondary: "reuiGradSecondary",
    gradBar: "reuiGradBar",
    stripePrimary: "reuiStripePrimary",
    stripeSecondary: "reuiStripeSecondary",
    glow: "reuiGlow",
  };

  return (
    <>
      <linearGradient id={defIds.gradPrimary} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor={primaryColor} stopOpacity={0.38} />
        <stop offset="75%" stopColor={primaryColor} stopOpacity={0.08} />
        <stop offset="100%" stopColor={primaryColor} stopOpacity={0} />
      </linearGradient>

      <linearGradient id={defIds.gradSecondary} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor={secondaryColor} stopOpacity={0.34} />
        <stop offset="75%" stopColor={secondaryColor} stopOpacity={0.06} />
        <stop offset="100%" stopColor={secondaryColor} stopOpacity={0} />
      </linearGradient>

      <linearGradient id={defIds.gradBar} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor={secondaryColor} stopOpacity={0.95} />
        <stop offset="100%" stopColor={secondaryColor} stopOpacity={0.58} />
      </linearGradient>

      <pattern
        id={defIds.stripePrimary}
        width="8"
        height="8"
        patternUnits="userSpaceOnUse"
        patternTransform="rotate(45)"
      >
        <rect width="8" height="8" fill={primaryColor} fillOpacity={0.14} />
        <line x1="0" y1="0" x2="0" y2="8" stroke={primaryColor} strokeWidth="2.5" strokeOpacity={0.55} />
      </pattern>

      <pattern
        id={defIds.stripeSecondary}
        width="8"
        height="8"
        patternUnits="userSpaceOnUse"
        patternTransform="rotate(45)"
      >
        <rect width="8" height="8" fill={secondaryColor} fillOpacity={0.18} />
        <line x1="0" y1="0" x2="0" y2="8" stroke={secondaryColor} strokeWidth="2.5" strokeOpacity={0.65} />
      </pattern>

      <filter id={defIds.glow} x="-40%" y="-40%" width="180%" height="180%">
        <feGaussianBlur stdDeviation="3.5" result="blur" />
        <feMerge>
          <feMergeNode in="blur" />
          <feMergeNode in="SourceGraphic" />
        </feMerge>
      </filter>
    </>
  );
};

/**
 * ReUI-styled custom tooltip for Recharts charts, adapted to MUI theme tokens.
 */
export const ReuiTooltip = ({
  active,
  payload,
  label,
  valueFormatter,
  labelFormatter,
  hideLabel = false,
}) => {
  const theme = useTheme();

  if (!active || !payload || payload.length === 0) {
    return null;
  }

  const isDark = theme.palette.mode === "dark";
  const formattedLabel = labelFormatter ? labelFormatter(label, payload) : label;

  return (
    <Box
      sx={{
        minWidth: 165,
        px: 1.5,
        py: 1.15,
        borderRadius: "12px",
        bgcolor: isDark ? alpha("#09090B", 0.94) : alpha("#FFFFFF", 0.96),
        backdropFilter: "blur(10px)",
        border: `1px solid ${alpha(theme.palette.divider, isDark ? 0.9 : 1)}`,
        boxShadow: isDark
          ? "0 12px 30px -6px rgba(0, 0, 0, 0.65)"
          : "0 12px 30px -6px rgba(15, 23, 42, 0.16)",
      }}
    >
      {!hideLabel && formattedLabel !== undefined && formattedLabel !== "" ? (
        <Typography
          sx={{
            fontSize: 12,
            fontWeight: 700,
            color: theme.palette.text.primary,
            mb: 0.75,
            pb: 0.5,
            borderBottom: `1px solid ${alpha(theme.palette.divider, 0.65)}`,
          }}
        >
          {formattedLabel}
        </Typography>
      ) : null}

      <Stack spacing={0.55}>
        {payload.map((entry, idx) => {
          const rawName = entry.name ?? entry.dataKey ?? "Value";
          const rawVal = entry.value;
          const formatted = valueFormatter
            ? valueFormatter(rawVal, rawName, entry)
            : [rawVal, rawName];
          const displayVal = Array.isArray(formatted) ? formatted[0] : formatted;
          const displayName = Array.isArray(formatted) ? formatted[1] : rawName;
          const rawColor = entry.color || entry.payload?.fill;
          const dotColor =
            rawColor && !String(rawColor).startsWith("url(")
              ? rawColor
              : REUI_CHART_PALETTE[(idx + 1) % REUI_CHART_PALETTE.length];

          return (
            <Stack
              key={`${rawName}-${idx}`}
              direction="row"
              alignItems="center"
              justifyContent="space-between"
              spacing={2}
            >
              <Stack direction="row" alignItems="center" spacing={0.85}>
                <Box
                  sx={{
                    width: 8,
                    height: 8,
                    borderRadius: "3px",
                    bgcolor: dotColor,
                    flexShrink: 0,
                  }}
                />
                <Typography
                  sx={{
                    fontSize: 12,
                    fontWeight: 500,
                    color: theme.palette.text.secondary,
                  }}
                >
                  {displayName}
                </Typography>
              </Stack>
              <Typography
                sx={{
                  fontSize: 12.5,
                  fontWeight: 700,
                  fontVariantNumeric: "tabular-nums",
                  color: theme.palette.text.primary,
                }}
              >
                {displayVal}
              </Typography>
            </Stack>
          );
        })}
      </Stack>
    </Box>
  );
};

/**
 * ReUI-styled compact legend for Recharts.
 */
export const ReuiLegend = ({ payload }) => {
  const theme = useTheme();
  if (!payload || payload.length === 0) return null;

  return (
    <Stack
      direction="row"
      flexWrap="wrap"
      justifyContent="center"
      spacing={2}
      useFlexGap
      sx={{ pt: 1 }}
    >
      {payload.map((entry, idx) => (
        <Stack key={`${entry.value}-${idx}`} direction="row" alignItems="center" spacing={0.75}>
          <Box
            sx={{
              width: 8,
              height: 8,
              borderRadius: "3px",
              bgcolor: entry.color || REUI_CHART_PALETTE[idx % REUI_CHART_PALETTE.length],
            }}
          />
          <Typography
            sx={{
              fontSize: 12,
              fontWeight: 600,
              color: theme.palette.text.secondary,
            }}
          >
            {entry.value}
          </Typography>
        </Stack>
      ))}
    </Stack>
  );
};

export const getReuiAxisProps = (theme) => ({
  axisLine: false,
  tickLine: false,
  tick: { fill: theme.palette.text.secondary, fontSize: 12 },
});

export const getReuiGridProps = (theme) => ({
  strokeDasharray: "3 3",
  vertical: false,
  stroke: alpha(theme.palette.divider, 0.8),
});
