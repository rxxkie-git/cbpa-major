import AutoAwesomeRoundedIcon from "@mui/icons-material/AutoAwesomeRounded";
import HubRoundedIcon from "@mui/icons-material/HubRounded";
import InsightsRoundedIcon from "@mui/icons-material/InsightsRounded";
import SpeedRoundedIcon from "@mui/icons-material/SpeedRounded";
import {
  alpha,
  Box,
  Chip,
  FormControl,
  Grid,
  InputLabel,
  LinearProgress,
  MenuItem,
  Paper,
  Select,
  Stack,
  TextField,
  Typography,
  useTheme,
} from "@mui/material";
import {
  CartesianGrid,
  Cell,
  Legend,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
  ZAxis,
} from "recharts";
import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import ChartCard from "../components/ChartCard";
import RfmScatterCard from "../components/charts/RfmScatterCard";
import {
  getReuiAxisProps,
  getReuiGridProps,
  renderReuiChartDefs,
  ReuiLegend,
  ReuiTooltip,
  useReuiChartIds,
} from "../components/charts/ReuiChartPrimitives";
import ErrorState from "../components/ErrorState";
import LoadingState from "../components/LoadingState";
import NoDatasetState from "../components/NoDatasetState";
import PageHeader from "../components/PageHeader";
import PcaScatter3D from "../components/PcaScatter3D";
import TiltedCard from "../components/TiltedCard";
import useApiData from "../hooks/useApiData";
import { getAnalysisResults } from "../services/api";
import { getDatasetId } from "../utils/storage";
import { formatCurrency } from "../utils/formatters";

const emptyResults = {
  totalClusters: 0,
  optimalK: 0,
  silhouetteScore: 0,
  clusterDistribution: [],
  scatterData: [],
  elbowMethod: [],
  clusterProfiles: [],
  modelMeta: {
    selectedAlgorithm: "unknown",
    bestSilhouetteScore: 0,
    candidateScores: [],
  },
};

const getProfileInsight = (label = "") => {
  const lower = String(label).toLowerCase();
  if (lower.includes("high")) {
    return "Top revenue drivers with frequent, recent orders. Prioritize VIP perks and early product access.";
  }
  if (lower.includes("loyal")) {
    return "Consistent repeat buyers. Ideal for subscription bundles, referral incentives, and tier upgrades.";
  }
  if (lower.includes("volatile") || lower.includes("attention")) {
    return "Moderate cadence with rising recency. Target with personalized reminders and time-bound offers.";
  }
  if (lower.includes("risk")) {
    return "Long time since last purchase and low frequency. Trigger win-back campaigns and reactivation discounts.";
  }
  return "Monitor recency and order cadence to tailor retention and cross-sell campaigns.";
};

// Analysis page explains how the clustering model behaved and how the clusters look.
const Results = () => {
  const navigate = useNavigate();
  const theme = useTheme();
  const elbowChartIds = useReuiChartIds();
  const hasDataset = Boolean(getDatasetId());
  const [clusterBy, setClusterBy] = useState("default");
  const [clusterCount, setClusterCount] = useState(4);

  const fetchAnalysisResults = useCallback(
    () => getAnalysisResults({ clusterBy, clusterCount }),
    [clusterBy, clusterCount]
  );

  const { data, loading, error, reload } = useApiData(fetchAnalysisResults, emptyResults, [fetchAnalysisResults], hasDataset);

  const clusterDistribution = Array.isArray(data?.clusterDistribution) ? data.clusterDistribution : [];
  const scatterData = Array.isArray(data?.scatterData) ? data.scatterData : [];
  const clusterProfiles = Array.isArray(data?.clusterProfiles) ? data.clusterProfiles : [];

  const hasClusterData = clusterDistribution.length > 0;
  const showInitialLoading = loading && !hasClusterData;
  const showBlockingError = Boolean(error) && !hasClusterData;

  if (showInitialLoading) {
    return (
      <LoadingState
        title="Loading analysis results..."
        description="Fetching cluster distribution, elbow scores, and RFM scatter points."
      />
    );
  }

  if (showBlockingError) {
    return <ErrorState message={error} onRetry={reload} />;
  }

  const noClusterData = !hasClusterData;
  const clusterSeries = noClusterData
    ? []
    : clusterDistribution.map((cluster) => ({
        ...cluster,
        points: scatterData.filter((point) => point.cluster === cluster.cluster),
      }));

  const chartTooltipStyle = {
    backgroundColor:
      theme.palette.mode === "light"
        ? alpha("#0F172A", 0.96)
        : alpha("#020617", 0.97),
    border: `1px solid ${alpha(theme.palette.divider, 0.95)}`,
    borderRadius: 14,
    color: "#F8FAFC",
    boxShadow: "0 10px 24px rgba(2, 6, 23, 0.28)",
  };

  const chartTooltipLabelStyle = {
    color: "#F8FAFC",
    fontWeight: 700,
  };

  const chartTooltipItemStyle = {
    color: "#E2E8F0",
    fontWeight: 600,
  };

  if (!loading && noClusterData) {
    return (
      <Box>
        <PageHeader
          eyebrow="Model Diagnostics"
          title="No analysis results available"
          subtitle="Upload a dataset first or refresh after customer segmentation completes."
          chipLabel="Awaiting data"
          actionLabel="Upload Data"
          onActionClick={() => navigate("/upload")}
        />
        <Paper sx={{ p: 4, mt: 3 }}>
          <Typography variant="h6">No clustering results found</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
            The analysis results page requires a successfully uploaded customer dataset. If you have already uploaded data, refresh the page or re-open the upload screen to ensure the dataset was stored.
          </Typography>
        </Paper>
      </Box>
    );
  }

  return (
    <Box>
      <PageHeader
        eyebrow="Model Diagnostics"
        title="Validate clustering quality and segment separation"
        subtitle="Review the number of clusters, compare the elbow curve, and inspect how customers are distributed across the RFM space."
        chipLabel={`Silhouette Score: ${data.silhouetteScore}`}
        actionLabel="Explore Customer Segments"
        onActionClick={() => navigate("/segments")}
      />

      {loading ? <LinearProgress sx={{ mb: 2 }} /> : null}
      {error ? (
        <Paper sx={{ p: 1.5, mb: 2 }}>
          <Typography variant="body2" color="warning.main">
            {`Unable to refresh results right now: ${error}`}
          </Typography>
        </Paper>
      ) : null}

      <Paper sx={{ p: 2.4, mb: 3 }}>
        <Stack direction={{ xs: "column", sm: "row" }} spacing={2} alignItems="center">
          <FormControl size="small" sx={{ minWidth: 220 }}>
            <InputLabel id="customer-cluster-by-label">Cluster By</InputLabel>
            <Select
              labelId="customer-cluster-by-label"
              label="Cluster By"
              value={clusterBy}
              onChange={(event) => setClusterBy(event.target.value)}
            >
              <MenuItem value="default">Default (Recency + Frequency + Monetary)</MenuItem>
              <MenuItem value="recency_frequency">Recency + Frequency</MenuItem>
              <MenuItem value="recency_monetary">Recency + Monetary</MenuItem>
              <MenuItem value="frequency_monetary">Frequency + Monetary</MenuItem>
              <MenuItem value="recency">Recency only</MenuItem>
              <MenuItem value="frequency">Frequency only</MenuItem>
              <MenuItem value="monetary">Monetary only</MenuItem>
            </Select>
          </FormControl>

          <TextField
            size="small"
            label="Cluster Count"
            type="number"
            value={clusterCount}
            onChange={(event) => setClusterCount(Number(event.target.value))}
            inputProps={{ min: 2, max: 12 }}
            sx={{ width: 160 }}
          />

          <Chip label={`Active clusterBy: ${clusterBy}`} variant="outlined" />
          <Chip label={`Active clusterCount: ${clusterCount}`} variant="outlined" />
        </Stack>
      </Paper>

      <Grid container spacing={3}>
        <Grid item xs={12}>
          <Paper
            sx={{
              p: 2.4,
              borderRadius: "24px",
              border: "1px solid",
              borderColor: alpha(theme.palette.divider, theme.palette.mode === "dark" ? 0.55 : 0.8),
              background:
                theme.palette.mode === "dark"
                  ? "linear-gradient(135deg, rgba(2,6,23,0.96), rgba(15,118,110,0.22), rgba(37,99,235,0.14))"
                  : "linear-gradient(135deg, rgba(15,118,110,0.10), rgba(37,99,235,0.08), rgba(249,115,22,0.06))",
            }}
          >
            <Typography
              variant="subtitle2"
              sx={{
                color: theme.palette.mode === "dark" ? theme.palette.primary.light : theme.palette.primary.main,
                letterSpacing: 0.8,
              }}
            >
              Trained Model Summary
            </Typography>
            <Typography
              variant="h6"
              sx={{
                mt: 0.6,
                color: theme.palette.text.primary,
                textShadow: theme.palette.mode === "dark" ? "0 1px 0 rgba(0,0,0,0.4)" : "none",
              }}
            >
              {`Selected algorithm: ${String(data.modelMeta?.selectedAlgorithm || "unknown").toUpperCase()}`}
            </Typography>
            <Typography variant="body2" sx={{ mt: 0.6, color: theme.palette.text.secondary }}>
              {`Best silhouette score: ${Number(data.modelMeta?.bestSilhouetteScore || 0).toFixed(2)}`}
            </Typography>

            <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5} sx={{ mt: 1.5 }}>
              <Chip label={`Cluster by: ${clusterBy}`} variant="outlined" />
              <Chip label={`Cluster count: ${clusterCount}`} variant="outlined" />
            </Stack>

            {Array.isArray(data.modelMeta?.candidateScores) && data.modelMeta.candidateScores.length > 0 ? (
              <Stack direction="row" spacing={1.5} sx={{ mt: 1.5, flexWrap: "wrap" }} useFlexGap>
                {data.modelMeta.candidateScores.map((candidate) => (
                  <Chip
                    key={candidate.algorithm}
                    label={`${candidate.algorithm.toUpperCase()} ${Number(candidate.silhouetteScore || 0).toFixed(2)}`}
                    variant="outlined"
                    sx={{
                      color: theme.palette.text.primary,
                      borderColor: alpha(theme.palette.divider, theme.palette.mode === "dark" ? 0.55 : 0.85),
                      bgcolor:
                        theme.palette.mode === "dark"
                          ? alpha(theme.palette.background.paper, 0.55)
                          : alpha("#FFFFFF", 0.75),
                    }}
                  />
                ))}
              </Stack>
            ) : null}
          </Paper>
        </Grid>

        <Grid item xs={12} md={4}>
          <TiltedCard
            containerWidth="100%"
            containerHeight="100%"
            rotateAmplitude={6}
            scaleOnHover={1.02}
            glare={0.25}
            shadow={0.25}
            borderRadius="16px"
            showTooltip={false}
            backContent={
              <Paper
                sx={{
                  p: 2.5,
                  minHeight: 148,
                  height: "100%",
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "space-between",
                }}
              >
                <Stack direction="row" justifyContent="space-between" alignItems="center" spacing={1}>
                  <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                    How Number of Clusters is Calculated
                  </Typography>
                  <Chip size="small" label={`K = ${data.totalClusters}`} color="primary" variant="outlined" />
                </Stack>
                <Typography variant="body2" color="text.secondary" sx={{ mt: 1, fontSize: 12.5, lineHeight: 1.45 }}>
                  Count of distinct customer groups formed by K-Means clustering on standardized RFM features (
                  {clusterBy === "default" ? "Recency, Frequency & Monetary" : clusterBy}), assigning each customer to its nearest centroid.
                </Typography>
              </Paper>
            }
          >
            <Paper sx={{ p: 2.5, minHeight: 148, height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
              <Stack direction="row" spacing={1.4} alignItems="center">
                <HubRoundedIcon color="primary" />
                <Box>
                  <Typography variant="subtitle2" color="text.secondary">
                    Number of Clusters
                  </Typography>
                  <Typography variant="h4">{data.totalClusters}</Typography>
                </Box>
              </Stack>
              <Typography variant="caption" color="text.secondary" sx={{ mt: 1.5, opacity: 0.75 }}>
                Click card to see how it&apos;s calculated
              </Typography>
            </Paper>
          </TiltedCard>
        </Grid>

        <Grid item xs={12} md={4}>
          <TiltedCard
            containerWidth="100%"
            containerHeight="100%"
            rotateAmplitude={6}
            scaleOnHover={1.02}
            glare={0.25}
            shadow={0.25}
            borderRadius="16px"
            showTooltip={false}
            backContent={
              <Paper
                sx={{
                  p: 2.5,
                  minHeight: 148,
                  height: "100%",
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "space-between",
                }}
              >
                <Stack direction="row" justifyContent="space-between" alignItems="center" spacing={1}>
                  <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                    How Optimal K is Calculated
                  </Typography>
                  <Chip size="small" label={`Best K = ${data.optimalK}`} color="secondary" variant="outlined" />
                </Stack>
                <Typography variant="body2" color="text.secondary" sx={{ mt: 1, fontSize: 12.5, lineHeight: 1.45 }}>
                  Selected by testing candidate cluster counts with the Elbow Method (within-cluster inertia) and Silhouette analysis to balance compact groups with clear separation.
                </Typography>
              </Paper>
            }
          >
            <Paper sx={{ p: 2.5, minHeight: 148, height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
              <Stack direction="row" spacing={1.4} alignItems="center">
                <AutoAwesomeRoundedIcon color="secondary" />
                <Box>
                  <Typography variant="subtitle2" color="text.secondary">
                    Optimal K
                  </Typography>
                  <Typography variant="h4">{data.optimalK}</Typography>
                </Box>
              </Stack>
              <Typography variant="caption" color="text.secondary" sx={{ mt: 1.5, opacity: 0.75 }}>
                Click card to see how it&apos;s calculated
              </Typography>
            </Paper>
          </TiltedCard>
        </Grid>

        <Grid item xs={12} md={4}>
          <TiltedCard
            containerWidth="100%"
            containerHeight="100%"
            rotateAmplitude={6}
            scaleOnHover={1.02}
            glare={0.25}
            shadow={0.25}
            borderRadius="16px"
            showTooltip={false}
            backContent={
              <Paper
                sx={{
                  p: 2.5,
                  minHeight: 148,
                  height: "100%",
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "space-between",
                }}
              >
                <Stack direction="row" justifyContent="space-between" alignItems="center" spacing={1}>
                  <Typography variant="subtitle2" sx={{ fontWeight: 700 }}>
                    How Silhouette Score is Calculated
                  </Typography>
                  <Chip
                    size="small"
                    label={`${Number(data.silhouetteScore || 0).toFixed(2)} / 1.00`}
                    color="success"
                    variant="outlined"
                  />
                </Stack>
                <Typography variant="body2" color="text.secondary" sx={{ mt: 1, fontSize: 12.5, lineHeight: 1.45 }}>
                  Mean of (b − a) / max(a, b) across all customers, where a is intra-cluster distance and b is nearest-cluster distance. Ranges from −1 to +1 (higher means cleaner separation).
                </Typography>
              </Paper>
            }
          >
            <Paper sx={{ p: 2.5, minHeight: 148, height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
              <Box>
                <Stack direction="row" spacing={1.4} alignItems="center">
                  <SpeedRoundedIcon color="success" />
                  <Box sx={{ flexGrow: 1 }}>
                    <Typography variant="subtitle2" color="text.secondary">
                      Silhouette Score
                    </Typography>
                    <Typography variant="h4">{data.silhouetteScore}</Typography>
                  </Box>
                </Stack>
                <LinearProgress
                  variant="determinate"
                  value={data.silhouetteScore * 100}
                  sx={{ mt: 1.5, height: 10, borderRadius: 999 }}
                />
              </Box>
              <Typography variant="caption" color="text.secondary" sx={{ mt: 1, opacity: 0.75 }}>
                Click card to see how it&apos;s calculated
              </Typography>
            </Paper>
          </TiltedCard>
        </Grid>

        <Grid item xs={12} lg={4}>
          <ChartCard
            title="Cluster Distribution"
            subtitle="Customer counts inside each K-Means output cluster."
            badge={`${data.totalClusters} Clusters`}
            height={340}
          >
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={clusterDistribution}
                  dataKey="customers"
                  nameKey="label"
                  outerRadius={110}
                  innerRadius={62}
                  paddingAngle={4}
                  cornerRadius={6}
                  stroke="none"
                >
                  {clusterDistribution.map((entry) => (
                    <Cell key={entry.cluster} fill={entry.fill} />
                  ))}
                </Pie>
                <Tooltip content={<ReuiTooltip hideLabel />} />
                <Legend verticalAlign="bottom" content={<ReuiLegend />} />
              </PieChart>
            </ResponsiveContainer>
          </ChartCard>
        </Grid>

        <Grid item xs={12} lg={8}>
          <RfmScatterCard
            clusterDistribution={clusterDistribution}
            scatterData={scatterData}
            clusterBy={clusterBy}
            clusterCount={clusterCount}
          />
        </Grid>

        <Grid item xs={12}>
          <ChartCard
            title="Elbow Method"
            subtitle="Within-cluster sum of squares across different K values."
            badge={`Optimal K: ${data.optimalK}`}
            height={280}
          >
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={data.elbowMethod} margin={{ top: 10, right: 14, left: 0, bottom: 0 }}>
                <defs>{renderReuiChartDefs(elbowChartIds, { primaryColor: "#10B981", secondaryColor: "#3B82F6" })}</defs>
                <CartesianGrid {...getReuiGridProps(theme)} />
                <XAxis dataKey="k" {...getReuiAxisProps(theme)} />
                <YAxis {...getReuiAxisProps(theme)} />
                <Tooltip content={<ReuiTooltip labelFormatter={(k) => `K = ${k}`} />} />
                <Line
                  type="monotone"
                  dataKey="inertia"
                  name="Inertia"
                  stroke="#3B82F6"
                  strokeWidth={3}
                  dot={{ r: 4, fill: "#3B82F6", strokeWidth: 2, stroke: theme.palette.background.paper }}
                  activeDot={{ r: 6, fill: "#3B82F6", stroke: "#FFFFFF", strokeWidth: 2, filter: `url(#${elbowChartIds.glow})` }}
                />
              </LineChart>
            </ResponsiveContainer>
          </ChartCard>
        </Grid>

        <Grid item xs={12}>
          <Paper sx={{ p: 2.5 }}>
            <Stack direction="row" spacing={1.3} alignItems="center">
              <InsightsRoundedIcon color="secondary" />
              <Box>
                <Typography variant="h6">Cluster Profiles</Typography>
                <Typography variant="body2" color="text.secondary" sx={{ mt: 0.4 }}>
                  Average RFM values help interpret each segment in business language.
                </Typography>
              </Box>
            </Stack>

            <Grid container spacing={2.2} sx={{ mt: 0.8 }}>
              {clusterProfiles.map((profile) => {
                const distMatch = clusterDistribution.find((d) => d.cluster === profile.cluster);
                const totalAll = clusterDistribution.reduce((sum, d) => sum + Number(d.customers || 0), 0);
                const customerCount = Number(profile.customers ?? distMatch?.customers ?? 0);
                const sharePct = totalAll > 0 ? ((customerCount / totalAll) * 100).toFixed(1) : null;
                const estRevenue = customerCount > 0 ? customerCount * Number(profile.avgMonetary || 0) : null;

                return (
                  <Grid item xs={12} sm={6} lg={3} key={profile.cluster}>
                    <TiltedCard
                      containerWidth="100%"
                      containerHeight="100%"
                      rotateAmplitude={6}
                      scaleOnHover={1.02}
                      glare={0.25}
                      shadow={0.25}
                      borderRadius="20px"
                      showTooltip={false}
                      backContent={
                        <Box
                          sx={{
                            p: 2.2,
                            minHeight: 168,
                            height: "100%",
                            borderRadius: "20px",
                            backgroundColor: theme.palette.mode === "dark" ? "#1e1e24" : "#ffffff",
                            border: "1px solid",
                            borderColor: alpha(profile.fill, 0.45),
                            display: "flex",
                            flexDirection: "column",
                            justifyContent: "space-between",
                          }}
                        >
                          <Stack direction="row" justifyContent="space-between" alignItems="center" spacing={1}>
                            <Typography variant="subtitle2" sx={{ fontWeight: 800 }}>
                              {profile.cluster} - {profile.label}
                            </Typography>
                            {sharePct ? (
                              <Chip
                                size="small"
                                label={`${sharePct}% share`}
                                sx={{
                                  height: 22,
                                  fontSize: 11,
                                  fontWeight: 700,
                                  bgcolor: alpha(profile.fill, 0.2),
                                  color: profile.fill,
                                }}
                              />
                            ) : null}
                          </Stack>
                          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.8, fontSize: 12.5, lineHeight: 1.45 }}>
                            {getProfileInsight(profile.label)}
                          </Typography>
                          {estRevenue !== null ? (
                            <Typography variant="caption" sx={{ mt: 1, fontWeight: 700 }}>
                              {`Est. Value: ${formatCurrency(estRevenue)}`}
                            </Typography>
                          ) : null}
                        </Box>
                      }
                    >
                      <Box
                        sx={{
                          p: 2.2,
                          minHeight: 168,
                          height: "100%",
                          borderRadius: "20px",
                          backgroundColor: alpha(profile.fill, 0.08),
                          border: "1px solid",
                          borderColor: alpha(profile.fill, 0.24),
                          display: "flex",
                          flexDirection: "column",
                          justifyContent: "space-between",
                        }}
                      >
                        <Stack direction="row" justifyContent="space-between" alignItems="center" spacing={1}>
                          <Typography variant="subtitle2" sx={{ fontWeight: 800 }}>
                            {profile.cluster}
                          </Typography>
                          {customerCount > 0 ? (
                            <Chip
                              size="small"
                              label={`${customerCount.toLocaleString()}`}
                              sx={{
                                height: 22,
                                fontSize: 11,
                                fontWeight: 700,
                                bgcolor: alpha(profile.fill, 0.16),
                                color: profile.fill,
                              }}
                            />
                          ) : null}
                        </Stack>

                        <Typography variant="h6" sx={{ mt: 1, fontWeight: 800 }}>
                          {profile.label}
                        </Typography>

                        <Stack spacing={0.3} sx={{ mt: 1.2 }}>
                          <Typography variant="caption" color="text.secondary">
                            {`Avg Recency: ${profile.avgRecency} days`}
                          </Typography>
                          <Typography variant="caption" color="text.secondary">
                            {`Avg Frequency: ${profile.avgFrequency} · Avg Monetary: ${formatCurrency(profile.avgMonetary)}`}
                          </Typography>
                        </Stack>
                      </Box>
                    </TiltedCard>
                  </Grid>
                );
              })}
            </Grid>
          </Paper>
        </Grid>
      </Grid>
    </Box>
  );
};

export default Results;
