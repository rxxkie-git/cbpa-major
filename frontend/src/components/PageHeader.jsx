import ArrowForwardRoundedIcon from "@mui/icons-material/ArrowForwardRounded";
import { Box, Stack, Typography, useTheme } from "@mui/material";
import "./DataHubGate.css";

// Monochrome AgentGate-styled header card for every page.
const PageHeader = ({ eyebrow, title, subtitle, chipLabel, actionLabel, onActionClick }) => {
  const theme = useTheme();

  return (
    <Box
      className="dh-shell dh-card"
      style={{ colorScheme: theme.palette.mode }}
      sx={{ mb: 3 }}
    >
      <Box
        className="dh-card__inner"
        sx={{
          px: { xs: 2.5, md: 3.5 },
          py: { xs: 2.2, md: 2.8 },
        }}
      >
        <Stack
          direction={{ xs: "column", md: "row" }}
          spacing={2}
          alignItems={{ xs: "flex-start", md: "center" }}
          justifyContent="space-between"
        >
          <Box>
            {eyebrow ? (
              <Typography
                variant="overline"
                className="dh-muted"
                sx={{ fontWeight: 700, letterSpacing: 1.6, fontSize: 11 }}
              >
                {eyebrow}
              </Typography>
            ) : null}
            <Typography variant="h4" sx={{ mt: 0.4, mb: 0.8, fontWeight: 700 }}>
              {title}
            </Typography>
            <Typography className="dh-muted" sx={{ maxWidth: 740, fontSize: "0.95rem", lineHeight: 1.55 }}>
              {subtitle}
            </Typography>
          </Box>

          <Stack direction="row" spacing={1.25} flexWrap="wrap" useFlexGap alignItems="center">
            {chipLabel ? (
              <span className="dh-pill-badge" style={{ padding: "7px 14px", fontSize: 12.5 }}>
                {chipLabel}
              </span>
            ) : null}

            {actionLabel ? (
              <button
                type="button"
                className="dh-tap dh-tap--primary"
                onClick={onActionClick}
              >
                <span>{actionLabel}</span>
                <ArrowForwardRoundedIcon sx={{ fontSize: 17 }} />
              </button>
            ) : null}
          </Stack>
        </Stack>
      </Box>
    </Box>
  );
};

export default PageHeader;
