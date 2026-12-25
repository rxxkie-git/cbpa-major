import { alpha, Box, Chip, Stack, Typography, useTheme } from "@mui/material";
import { motion, useReducedMotion } from "motion/react";
import "./DataHubGate.css";

// Standardized monochrome AgentGate wrapper with ReUI-inspired Motion entrance and badge slot.
const ChartCard = ({ title, subtitle, badge, action, height = 320, children }) => {
  const theme = useTheme();
  const prefersReducedMotion = useReducedMotion();

  return (
    <motion.div
      initial={prefersReducedMotion ? false : { opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.32, ease: [0.22, 1, 0.36, 1] }}
      style={{ height: "100%" }}
    >
      <Box className="dh-shell dh-card" style={{ colorScheme: theme.palette.mode, height: "100%" }}>
        <Box className="dh-card__inner" sx={{ height: "100%", p: 2.4 }}>
          <Stack direction="row" justifyContent="space-between" spacing={1.5} alignItems="flex-start">
            <Box>
              <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap>
                <Typography variant="h6" sx={{ fontSize: 16, fontWeight: 700 }}>
                  {title}
                </Typography>
                {badge ? (
                  <Chip
                    size="small"
                    label={badge}
                    sx={{
                      height: 22,
                      fontSize: 11,
                      fontWeight: 700,
                      borderRadius: "8px",
                      bgcolor: alpha("#10B981", theme.palette.mode === "dark" ? 0.16 : 0.12),
                      color: theme.palette.mode === "dark" ? "#34D399" : "#059669",
                      border: `1px solid ${alpha("#10B981", 0.28)}`,
                    }}
                  />
                ) : null}
              </Stack>
              {subtitle ? (
                <Typography className="dh-muted" sx={{ fontSize: 13, mt: 0.45 }}>
                  {subtitle}
                </Typography>
              ) : null}
            </Box>
            {action}
          </Stack>

          <Box sx={{ mt: 2.2, height }}>{children}</Box>
        </Box>
      </Box>
    </motion.div>
  );
};

export default ChartCard;
