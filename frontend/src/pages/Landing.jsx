import ArrowOutwardRoundedIcon from "@mui/icons-material/ArrowOutwardRounded";
import AutoGraphRoundedIcon from "@mui/icons-material/AutoGraphRounded";
import BubbleChartRoundedIcon from "@mui/icons-material/BubbleChartRounded";
import CloudUploadRoundedIcon from "@mui/icons-material/CloudUploadRounded";
import DarkModeRoundedIcon from "@mui/icons-material/DarkModeRounded";
import InsightsRoundedIcon from "@mui/icons-material/InsightsRounded";
import InventoryRoundedIcon from "@mui/icons-material/InventoryRounded";
import LightModeRoundedIcon from "@mui/icons-material/LightModeRounded";
import {
  alpha,
  AppBar,
  Box,
  Button,
  Chip,
  Container,
  Grid,
  IconButton,
  Paper,
  Stack,
  Toolbar,
  Tooltip,
  Typography,
  useTheme,
} from "@mui/material";
import { Link as RouterLink } from "react-router-dom";
import { SignInButton, useAuth } from "@clerk/clerk-react";
import { landingQuickLinks } from "../utils/navigation";
import ChartCurveIcon from "../components/ChartCurveIcon";
import TiltedCard, { TiltedCardLayer } from "../components/TiltedCard";

const workflowSteps = [
  {
    step: "01",
    title: "Ingest & Validate",
    description:
      "Upload CSV or Excel transaction files in Data Hub with instant schema checks and raw record preview.",
  },
  {
    step: "02",
    title: "RFM + K-Means Engine",
    description:
      "Automatically score Recency, Frequency, and Monetary value, then group customers with silhouette-verified clusters.",
  },
  {
    step: "03",
    title: "Insights & Stock Action",
    description:
      "Turn segment behavior into retention recommendations, product demand forecasts, and inventory controls.",
  },
];

const highlights = [
  {
    title: "RFM-Driven Profiling",
    description:
      "Recency, frequency, and monetary signals are normalized into clean, comparable customer metrics across every cohort.",
    icon: AutoGraphRoundedIcon,
  },
  {
    title: "K-Means Cluster Diagnostics",
    description:
      "Unsupervised clustering surfaces distinct buyer personas backed by silhouette scoring and centroid breakdowns.",
    icon: BubbleChartRoundedIcon,
  },
  {
    title: "Demand, Orders & Inventory",
    description:
      "Connect customer behavior directly to order tracking, product movement analysis, and real-time stock management.",
    icon: InsightsRoundedIcon,
  },
];

const previewSegments = [
  { name: "High Value", share: "34%", width: "78%", color: "#00997a" },
  { name: "Loyal", share: "29%", width: "64%", color: "#1d5bf0" },
  { name: "Volatile", share: "22%", width: "48%", color: "#f97316" },
  { name: "At Risk", share: "15%", width: "32%", color: "#a855f7" },
];

// Public-facing landing page styled to match the CBPA Studio monochrome workspace.
const Landing = ({ mode = "dark", onToggleTheme }) => {
  const theme = useTheme();
  const { isSignedIn } = useAuth();
  const isDark = theme.palette.mode === "dark";
  const ink = theme.palette.text.primary;
  const muted = theme.palette.text.secondary;
  const border = theme.palette.divider;
  const surface = theme.palette.background.paper;
  const raised = isDark ? "#232327" : "#ffffff";

  const scrollToSection = (id) => {
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <Box
      sx={{
        minHeight: "100vh",
        backgroundColor: theme.palette.background.default,
        color: ink,
        position: "relative",
        overflowX: "hidden",
        backgroundImage: isDark
          ? "radial-gradient(circle at 18% 0%, rgba(255,255,255,0.06), transparent 36%), radial-gradient(circle at 85% 12%, rgba(255,255,255,0.04), transparent 32%)"
          : "radial-gradient(circle at 18% 0%, rgba(24,24,27,0.05), transparent 38%), radial-gradient(circle at 85% 12%, rgba(24,24,27,0.04), transparent 34%)",
      }}
    >
      {/* Top Navigation */}
      <AppBar
        position="sticky"
        elevation={0}
        sx={{
          backgroundColor: alpha(theme.palette.background.default, 0.8),
          backdropFilter: "blur(14px)",
          borderBottom: `1px solid ${border}`,
          boxShadow: "none",
        }}
      >
        <Container maxWidth="xl">
          <Toolbar disableGutters sx={{ py: 1, gap: 2 }}>
            <Stack
              direction="row"
              spacing={1.5}
              alignItems="center"
              sx={{ flexGrow: 1 }}
            >
              <Box
                sx={{
                  width: 40,
                  height: 40,
                  borderRadius: "12px",
                  display: "grid",
                  placeItems: "center",
                  backgroundColor: ink,
                  color: theme.palette.primary.contrastText,
                }}
              >
                <ChartCurveIcon size={20} />
              </Box>
              <Box>
                <Typography
                  variant="subtitle1"
                  sx={{ fontWeight: 700, lineHeight: 1.2, color: ink }}
                >
                  CBPA Studio
                </Typography>
                <Typography variant="caption" sx={{ color: muted }}>
                  RFM + K-Means Intelligence
                </Typography>
              </Box>
            </Stack>

            <Stack
              direction="row"
              spacing={1}
              alignItems="center"
              sx={{ display: { xs: "none", md: "flex" } }}
            >
              <Button
                onClick={() => scrollToSection("workflow-section")}
                sx={{ color: muted, "&:hover": { color: ink } }}
              >
                Workflow
              </Button>
              <Button
                onClick={() => scrollToSection("features-section")}
                sx={{ color: muted, "&:hover": { color: ink } }}
              >
                Capabilities
              </Button>
              <Button
                onClick={() => scrollToSection("workspace-section")}
                sx={{ color: muted, "&:hover": { color: ink } }}
              >
                Workspace
              </Button>
            </Stack>

            <Stack direction="row" spacing={1.25} alignItems="center">
              {onToggleTheme && (
                <Tooltip title={`Switch to ${mode === "dark" ? "light" : "dark"} mode`}>
                  <IconButton
                    onClick={onToggleTheme}
                    size="small"
                    sx={{
                      width: 38,
                      height: 38,
                      borderRadius: "12px",
                      border: `1px solid ${border}`,
                      backgroundColor: surface,
                      color: ink,
                    }}
                  >
                    {mode === "dark" ? (
                      <LightModeRoundedIcon fontSize="small" />
                    ) : (
                      <DarkModeRoundedIcon fontSize="small" />
                    )}
                  </IconButton>
                </Tooltip>
              )}

              {isSignedIn ? (
                <Button
                  component={RouterLink}
                  to="/dashboard"
                  variant="contained"
                  endIcon={<ArrowOutwardRoundedIcon fontSize="small" />}
                  sx={{ borderRadius: "999px", px: 2.5 }}
                >
                  Open Dashboard
                </Button>
              ) : (
                <SignInButton mode="modal">
                  <Button
                    variant="contained"
                    endIcon={<ArrowOutwardRoundedIcon fontSize="small" />}
                    sx={{ borderRadius: "999px", px: 2.5 }}
                  >
                    Sign In
                  </Button>
                </SignInButton>
              )}
            </Stack>
          </Toolbar>
        </Container>
      </AppBar>

      {/* Hero Section */}
      <Container maxWidth="xl" sx={{ pt: { xs: 6, md: 10 }, pb: { xs: 6, md: 10 } }}>
        <Grid container spacing={{ xs: 5, md: 6 }} alignItems="center">
          <Grid item xs={12} md={6}>
            <Chip
              label="CUSTOMER BUYING PATTERN ANALYSIS"
              size="small"
              sx={{
                fontWeight: 700,
                letterSpacing: "0.08em",
                fontSize: "0.7rem",
                color: ink,
                backgroundColor: surface,
                border: `1px solid ${border}`,
                borderRadius: "999px",
                px: 1,
                height: 30,
              }}
            />

            <Typography
              variant="h1"
              sx={{
                mt: 2.5,
                color: ink,
                fontSize: { xs: "2.4rem", sm: "3.1rem", md: "3.85rem" },
                lineHeight: 1.05,
                maxWidth: 620,
              }}
            >
              Turn raw transactions into customer intelligence.
            </Typography>

            <Typography
              variant="body1"
              sx={{
                mt: 2.5,
                color: muted,
                fontSize: { xs: "1rem", md: "1.1rem" },
                lineHeight: 1.7,
                maxWidth: 560,
              }}
            >
              Upload your retail dataset, run RFM scoring and K-Means clustering,
              forecast product demand, and manage inventory in one unified studio.
            </Typography>

            <Stack
              direction={{ xs: "column", sm: "row" }}
              spacing={1.5}
              sx={{ mt: 4 }}
            >
              {isSignedIn ? (
                <Button
                  component={RouterLink}
                  to="/dashboard"
                  variant="contained"
                  size="large"
                  endIcon={<ArrowOutwardRoundedIcon />}
                  sx={{ borderRadius: "999px", py: 1.35, px: 3 }}
                >
                  Open Dashboard
                </Button>
              ) : (
                <SignInButton mode="modal">
                  <Button
                    variant="contained"
                    size="large"
                    endIcon={<ArrowOutwardRoundedIcon />}
                    sx={{ borderRadius: "999px", py: 1.35, px: 3 }}
                  >
                    Get Started
                  </Button>
                </SignInButton>
              )}

              <Button
                component={RouterLink}
                to="/upload"
                variant="outlined"
                size="large"
                startIcon={<CloudUploadRoundedIcon />}
                sx={{ borderRadius: "999px", py: 1.35, px: 2.75 }}
              >
                Upload Dataset
              </Button>

              <Button
                component={RouterLink}
                to="/inventory"
                variant="outlined"
                size="large"
                startIcon={<InventoryRoundedIcon />}
                sx={{ borderRadius: "999px", py: 1.35, px: 2.75 }}
              >
                Inventory
              </Button>
            </Stack>

            <Stack
              direction="row"
              spacing={3}
              flexWrap="wrap"
              useFlexGap
              sx={{
                mt: 5,
                pt: 3.5,
                borderTop: `1px solid ${border}`,
              }}
            >
              {[
                { value: "RFM + K-Means", label: "Automated cohort engine" },
                { value: "10 Modules", label: "End-to-end analytics suite" },
                { value: "CSV / XLSX", label: "Instant dataset ingestion" },
              ].map((item) => (
                <Box key={item.label} sx={{ minWidth: 140 }}>
                  <Typography variant="h6" sx={{ color: ink, fontWeight: 700 }}>
                    {item.value}
                  </Typography>
                  <Typography variant="body2" sx={{ color: muted, mt: 0.25 }}>
                    {item.label}
                  </Typography>
                </Box>
              ))}
            </Stack>
          </Grid>

          {/* Studio Preview Card */}
          <Grid item xs={12} md={6}>
            <TiltedCard
              containerWidth="100%"
              containerHeight="auto"
              rotateAmplitude={8}
              scaleOnHover={1.03}
              glare={0.4}
              shadow={0.5}
              borderRadius="24px"
              captionText="Click to flip preview"
              backContent={
                <Paper
                  sx={{
                    height: "100%",
                    p: { xs: 2.5, md: 3.5 },
                    borderRadius: "24px",
                    backgroundColor: surface,
                    border: `1px solid ${border}`,
                    display: "flex",
                    flexDirection: "column",
                    justifyContent: "space-between",
                  }}
                >
                  <Stack
                    direction="row"
                    justifyContent="space-between"
                    alignItems="center"
                    sx={{ pb: 2.5, borderBottom: `1px solid ${border}` }}
                  >
                    <Stack direction="row" spacing={1.25} alignItems="center">
                      <Box
                        sx={{
                          width: 10,
                          height: 10,
                          borderRadius: "50%",
                          backgroundColor: "#149766",
                        }}
                      />
                      <Typography variant="subtitle2" sx={{ fontWeight: 700, color: ink }}>
                        CBPA Studio · Model Diagnostics
                      </Typography>
                    </Stack>
                    <Chip
                      label="Click to flip back"
                      size="small"
                      sx={{
                        fontWeight: 600,
                        fontSize: "0.75rem",
                        backgroundColor: raised,
                        color: ink,
                        border: `1px solid ${border}`,
                      }}
                    />
                  </Stack>

                  <Stack spacing={1.75} sx={{ my: 2.5 }}>
                    {[
                      {
                        title: "RFM Feature Scaling",
                        detail: "Standardized Recency, Frequency & Monetary vectors",
                        metric: "3D PCA",
                      },
                      {
                        title: "K-Means Centroids",
                        detail: "Auto-tuned K via Elbow & Silhouette validation",
                        metric: "K = 4",
                      },
                      {
                        title: "Demand & Stock Sync",
                        detail: "Cohort velocity linked to SKU reorder thresholds",
                        metric: "Live",
                      },
                    ].map((row) => (
                      <Box
                        key={row.title}
                        sx={{
                          p: 2,
                          borderRadius: "16px",
                          backgroundColor: raised,
                          border: `1px solid ${border}`,
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center",
                          gap: 2,
                        }}
                      >
                        <Box>
                          <Typography variant="subtitle2" sx={{ color: ink, fontWeight: 700 }}>
                            {row.title}
                          </Typography>
                          <Typography variant="caption" sx={{ color: muted }}>
                            {row.detail}
                          </Typography>
                        </Box>
                        <Chip
                          label={row.metric}
                          size="small"
                          sx={{
                            fontWeight: 700,
                            fontSize: "0.72rem",
                            backgroundColor: surface,
                            color: ink,
                            border: `1px solid ${border}`,
                          }}
                        />
                      </Box>
                    ))}
                  </Stack>

                  <Typography variant="caption" sx={{ color: muted }}>
                    Powered by scikit-learn RFM clustering · Click anywhere on card to return
                  </Typography>
                </Paper>
              }
            >
              <Paper
                sx={{
                  p: { xs: 2.5, md: 3.5 },
                  borderRadius: "24px",
                  backgroundColor: surface,
                  border: `1px solid ${border}`,
                  position: "relative",
                }}
              >
                <TiltedCardLayer depth={14}>
                  <Stack
                    direction="row"
                    justifyContent="space-between"
                    alignItems="center"
                    sx={{ pb: 2.5, borderBottom: `1px solid ${border}` }}
                  >
                    <Stack direction="row" spacing={1.25} alignItems="center">
                      <Box
                        sx={{
                          width: 10,
                          height: 10,
                          borderRadius: "50%",
                          backgroundColor: "#149766",
                        }}
                      />
                      <Typography variant="subtitle2" sx={{ fontWeight: 700, color: ink }}>
                        CBPA Studio · Workspace Preview
                      </Typography>
                    </Stack>
                    <Chip
                      label="Silhouette 0.68"
                      size="small"
                      sx={{
                        fontWeight: 600,
                        fontSize: "0.75rem",
                        backgroundColor: raised,
                        color: ink,
                        border: `1px solid ${border}`,
                      }}
                    />
                  </Stack>
                </TiltedCardLayer>

                <TiltedCardLayer depth={24}>
                  <Grid container spacing={1.75} sx={{ mt: 1.5 }}>
                    {[
                      { label: "Active Customers", value: "4,372", delta: "+12.4%" },
                      { label: "Total Revenue", value: "$891.1K", delta: "+8.9%" },
                      { label: "Clusters Found", value: "4 Cohorts", delta: "Optimal K" },
                    ].map((kpi) => (
                      <Grid item xs={12} sm={4} key={kpi.label}>
                        <Box
                          sx={{
                            p: 2,
                            borderRadius: "16px",
                            backgroundColor: raised,
                            border: `1px solid ${border}`,
                          }}
                        >
                          <Typography variant="caption" sx={{ color: muted }}>
                            {kpi.label}
                          </Typography>
                          <Typography variant="h6" sx={{ color: ink, mt: 0.5, fontWeight: 700 }}>
                            {kpi.value}
                          </Typography>
                          <Typography
                            variant="caption"
                            sx={{ color: "#149766", fontWeight: 600, display: "block", mt: 0.25 }}
                          >
                            {kpi.delta}
                          </Typography>
                        </Box>
                      </Grid>
                    ))}
                  </Grid>
                </TiltedCardLayer>

                <TiltedCardLayer depth={32}>
                  <Box
                    sx={{
                      mt: 2.25,
                      p: 2.5,
                      borderRadius: "16px",
                      backgroundColor: raised,
                      border: `1px solid ${border}`,
                    }}
                  >
                    <Stack
                      direction="row"
                      justifyContent="space-between"
                      alignItems="center"
                      sx={{ mb: 2 }}
                    >
                      <Typography variant="subtitle2" sx={{ color: ink, fontWeight: 700 }}>
                        Segment Distribution
                      </Typography>
                      <Typography variant="caption" sx={{ color: muted }}>
                        RFM K-Means Output
                      </Typography>
                    </Stack>

                    <Stack spacing={1.6}>
                      {previewSegments.map((seg) => (
                        <Box key={seg.name}>
                          <Stack
                            direction="row"
                            justifyContent="space-between"
                            alignItems="center"
                            sx={{ mb: 0.6 }}
                          >
                            <Stack direction="row" spacing={1} alignItems="center">
                              <Box
                                sx={{
                                  width: 8,
                                  height: 8,
                                  borderRadius: "50%",
                                  backgroundColor: seg.color,
                                  flexShrink: 0,
                                }}
                              />
                              <Typography variant="body2" sx={{ color: ink, fontWeight: 600 }}>
                                {seg.name}
                              </Typography>
                            </Stack>
                            <Typography variant="body2" sx={{ color: muted, fontWeight: 600 }}>
                              {seg.share}
                            </Typography>
                          </Stack>
                          <Box
                            sx={{
                              height: 7,
                              borderRadius: "999px",
                              backgroundColor: isDark
                                ? "rgba(255,255,255,0.08)"
                                : "rgba(0,0,0,0.08)",
                              overflow: "hidden",
                            }}
                          >
                            <Box
                              sx={{
                                height: "100%",
                                width: seg.width,
                                borderRadius: "999px",
                                backgroundColor: ink,
                              }}
                            />
                          </Box>
                        </Box>
                      ))}
                    </Stack>
                  </Box>
                </TiltedCardLayer>
              </Paper>
            </TiltedCard>
          </Grid>
        </Grid>
      </Container>

      {/* Workflow Section */}
      <Container id="workflow-section" maxWidth="xl" sx={{ py: { xs: 5, md: 7 } }}>
        <Box sx={{ mb: 4 }}>
          <Typography
            variant="overline"
            sx={{ color: muted, fontWeight: 700, letterSpacing: "0.12em" }}
          >
            HOW IT WORKS
          </Typography>
          <Typography variant="h4" sx={{ mt: 0.75, color: ink }}>
            From raw spreadsheet to clear decisions
          </Typography>
        </Box>

        <Grid container spacing={2.5}>
          {workflowSteps.map((item) => (
            <Grid item xs={12} md={4} key={item.step}>
              <Paper
                sx={{
                  p: 3,
                  height: "100%",
                  backgroundColor: surface,
                  border: `1px solid ${border}`,
                }}
              >
                <Typography
                  variant="overline"
                  sx={{
                    color: muted,
                    fontWeight: 800,
                    letterSpacing: "0.1em",
                  }}
                >
                  STEP {item.step}
                </Typography>
                <Typography variant="h6" sx={{ mt: 1, color: ink }}>
                  {item.title}
                </Typography>
                <Typography
                  variant="body2"
                  sx={{ mt: 1.25, color: muted, lineHeight: 1.75 }}
                >
                  {item.description}
                </Typography>
              </Paper>
            </Grid>
          ))}
        </Grid>
      </Container>

      {/* Capabilities Section */}
      <Container id="features-section" maxWidth="xl" sx={{ py: { xs: 5, md: 7 } }}>
        <Box sx={{ mb: 4 }}>
          <Typography
            variant="overline"
            sx={{ color: muted, fontWeight: 700, letterSpacing: "0.12em" }}
          >
            CORE CAPABILITIES
          </Typography>
          <Typography variant="h4" sx={{ mt: 0.75, color: ink }}>
            Built for customer &amp; inventory intelligence
          </Typography>
        </Box>

        <Grid container spacing={3}>
          {highlights.map((item) => {
            const Icon = item.icon;
            return (
              <Grid item xs={12} md={4} key={item.title}>
                <Paper
                  sx={{
                    p: 3.5,
                    height: "100%",
                    backgroundColor: surface,
                    border: `1px solid ${border}`,
                    transition: "transform 0.2s ease, border-color 0.2s ease",
                    "&:hover": {
                      transform: "translateY(-4px)",
                      borderColor: isDark
                        ? "rgba(255,255,255,0.22)"
                        : "rgba(0,0,0,0.22)",
                    },
                  }}
                >
                  <Box
                    sx={{
                      width: 48,
                      height: 48,
                      borderRadius: "14px",
                      display: "grid",
                      placeItems: "center",
                      color: ink,
                      backgroundColor: raised,
                      border: `1px solid ${border}`,
                    }}
                  >
                    <Icon fontSize="small" />
                  </Box>
                  <Typography variant="h6" sx={{ mt: 2.25, color: ink }}>
                    {item.title}
                  </Typography>
                  <Typography
                    variant="body2"
                    sx={{ mt: 1.25, lineHeight: 1.75, color: muted }}
                  >
                    {item.description}
                  </Typography>
                </Paper>
              </Grid>
            );
          })}
        </Grid>
      </Container>

      {/* Workspace Navigation Grid */}
      <Container
        id="workspace-section"
        maxWidth="xl"
        sx={{ pt: { xs: 5, md: 7 }, pb: { xs: 8, md: 12 } }}
      >
        <Typography
          variant="overline"
          sx={{ color: muted, fontWeight: 700, letterSpacing: "0.12em" }}
        >
          ANALYTICS WORKSPACE
        </Typography>
        <Typography variant="h4" sx={{ mt: 0.75, color: ink }}>
          Every tool in one unified shell
        </Typography>
        <Typography
          variant="body1"
          sx={{ mt: 1, maxWidth: 680, color: muted }}
        >
          Jump directly into any module—from data ingestion and order tracking to
          cluster diagnostics and stock management.
        </Typography>

        <Grid container spacing={2} sx={{ mt: 3 }}>
          {landingQuickLinks.slice(1).map((item) => {
            const Icon = item.icon;
            return (
              <Grid item xs={12} sm={6} md={4} key={item.path}>
                <Paper
                  component={RouterLink}
                  to={item.path}
                  sx={{
                    display: "flex",
                    alignItems: "center",
                    gap: 2,
                    p: 2.25,
                    borderRadius: "18px",
                    backgroundColor: surface,
                    border: `1px solid ${border}`,
                    textDecoration: "none",
                    transition: "transform 0.2s ease, border-color 0.2s ease, background-color 0.2s ease",
                    "&:hover": {
                      transform: "translateY(-3px)",
                      backgroundColor: raised,
                      borderColor: isDark
                        ? "rgba(255,255,255,0.22)"
                        : "rgba(0,0,0,0.22)",
                    },
                  }}
                >
                  <Box
                    sx={{
                      width: 44,
                      height: 44,
                      borderRadius: "12px",
                      display: "grid",
                      placeItems: "center",
                      flexShrink: 0,
                      color: ink,
                      backgroundColor: raised,
                      border: `1px solid ${border}`,
                    }}
                  >
                    <Icon fontSize="small" />
                  </Box>
                  <Box sx={{ minWidth: 0, flexGrow: 1 }}>
                    <Typography
                      sx={{
                        fontWeight: 700,
                        fontSize: "0.95rem",
                        color: ink,
                        lineHeight: 1.3,
                      }}
                    >
                      {item.label}
                    </Typography>
                    <Typography
                      variant="caption"
                      sx={{
                        color: muted,
                        display: "block",
                        mt: 0.25,
                        whiteSpace: "nowrap",
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                      }}
                    >
                      {item.description}
                    </Typography>
                  </Box>
                  <ArrowOutwardRoundedIcon sx={{ fontSize: 18, color: muted }} />
                </Paper>
              </Grid>
            );
          })}
        </Grid>
      </Container>

      {/* Footer */}
      <Box sx={{ borderTop: `1px solid ${border}`, py: 3.5 }}>
        <Container maxWidth="xl">
          <Stack
            direction={{ xs: "column", sm: "row" }}
            justifyContent="space-between"
            alignItems={{ xs: "flex-start", sm: "center" }}
            spacing={2}
          >
            <Typography variant="body2" sx={{ color: muted }}>
              CBPA Studio — Customer Buying Pattern Analysis &amp; Inventory Intelligence
            </Typography>
            <Stack direction="row" spacing={2}>
              <Button component={RouterLink} to="/about" size="small" sx={{ color: muted }}>
                About
              </Button>
              <Button component={RouterLink} to="/dashboard" size="small" sx={{ color: ink }}>
                Open Studio
              </Button>
            </Stack>
          </Stack>
        </Container>
      </Box>
    </Box>
  );
};

export default Landing;
