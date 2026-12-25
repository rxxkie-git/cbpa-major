import NorthEastRoundedIcon from "@mui/icons-material/NorthEastRounded";
import SouthRoundedIcon from "@mui/icons-material/SouthRounded";
import { Box, Stack, Typography, useTheme } from "@mui/material";
import { formatCurrency, formatNumber } from "../utils/formatters";
import "./DataHubGate.css";

// Monochrome AgentGate-styled KPI card used across dashboard and summary sections.
const KpiCard = ({ label, value, description, delta, icon }) => {
  const theme = useTheme();
  const isCurrency = label.toLowerCase().includes("revenue") || label.toLowerCase().includes("value");
  const parsedDelta = `${delta || "+0.0%"}`;
  const isPositive = !parsedDelta.startsWith("-");

  return (
    <Box className="dh-shell dh-card" style={{ colorScheme: theme.palette.mode, height: "100%" }}>
      <Box
        className="dh-card__inner"
        sx={{
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          p: 2.2,
        }}
      >
        <Stack direction="row" justifyContent="space-between" alignItems="center" spacing={1.5}>
          <Box sx={{ minWidth: 0 }}>
            <Typography className="dh-muted" sx={{ fontSize: 13, fontWeight: 560 }}>
              {label}
            </Typography>
            <Typography variant="h4" sx={{ mt: 0.75, fontWeight: 700 }}>
              {isCurrency ? formatCurrency(value) : formatNumber(value)}
            </Typography>
          </Box>

          <Box
            sx={{
              width: 48,
              height: 48,
              borderRadius: "14px",
              display: "grid",
              placeItems: "center",
              flexShrink: 0,
              backgroundColor: "var(--ag-recessed)",
              color: "var(--ag-ink)",
            }}
          >
            {icon}
          </Box>
        </Stack>

        <Stack direction="row" justifyContent="space-between" alignItems="center" spacing={1} sx={{ mt: 2.2 }}>
          <span className="dh-pill-badge">
            {isPositive ? (
              <NorthEastRoundedIcon sx={{ fontSize: 14, color: "#149766" }} />
            ) : (
              <SouthRoundedIcon sx={{ fontSize: 14, color: "#df554e" }} />
            )}
            <span>{parsedDelta}</span>
          </span>
          <Typography className="dh-muted" sx={{ fontSize: 12, maxWidth: 190, textAlign: "right" }}>
            {description}
          </Typography>
        </Stack>
      </Box>
    </Box>
  );
};

export default KpiCard;
