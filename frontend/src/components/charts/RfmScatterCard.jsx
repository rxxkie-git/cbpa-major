import { useMemo, useState } from "react";
import OpenInFullRoundedIcon from "@mui/icons-material/OpenInFullRounded";
import {
  alpha,
  Box,
  Button,
  Chip,
  Stack,
  ToggleButton,
  ToggleButtonGroup,
  Tooltip as MuiTooltip,
  Typography,
  useTheme,
} from "@mui/material";
import {
  CartesianGrid,
  ReferenceDot,
  ResponsiveContainer,
  Scatter,
  ScatterChart,
  Tooltip,
  XAxis,
  YAxis,
  ZAxis,
} from "recharts";
import ChartCard from "../ChartCard";
import RfmFullExplorerModal from "./RfmFullExplorerModal";
import { getReuiAxisProps, getReuiGridProps, ReuiTooltip } from "./ReuiChartPrimitives";
import { formatCurrency } from "../../utils/formatters";

const AXIS_MODES = {
  rf: {
    label: "R vs F",
    xKey: "plotRecency",
    rawXKey: "recency",
    xName: "Recency (days)",
    yKey: "plotFrequency",
    rawYKey: "frequency",
    yName: "Frequency",
    zKey: "monetary",
    zName: "Monetary",
  },
  fm: {
    label: "F vs M",
    xKey: "plotFrequency",
    rawXKey: "frequency",
    xName: "Frequency",
    yKey: "monetary",
    rawYKey: "monetary",
    yName: "Monetary",
    zKey: "recency",
    zName: "Recency (days)",
  },
  rm: {
    label: "R vs M",
    xKey: "plotRecency",
    rawXKey: "recency",
    xName: "Recency (days)",
    yKey: "monetary",
    rawYKey: "monetary",
    yName: "Monetary",
    zKey: "frequency",
    zName: "Frequency",
  },
};

const DENSITY_OPTIONS = [500, 1000, 2000];

// Deterministic hash in [-0.5, 0.5] so integer RFM points don't stack into rigid stripes.
const deterministicOffset = (seed, salt) => {
  const str = `${seed ?? ""}-${salt}`;
  let h = 2166136261;
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return ((h >>> 0) % 1000) / 1000 - 0.5;
};

/**
 * Interactive RFM Scatter Plot with deterministic micro-jitter, cluster centroids,
 * density control, cluster filter pills, axis-pair switching, and point inspection.
 */
const RfmScatterCard = ({
  clusterDistribution = [],
  scatterData = [],
  clusterBy = "default",
  clusterCount = 0,
}) => {
  const theme = useTheme();
  const [axisMode, setAxisMode] = useState("rf");
  const [focusDense, setFocusDense] = useState(false);
  const [spreadPoints, setSpreadPoints] = useState(true);
  const [showCentroids, setShowCentroids] = useState(true);
  const [maxPoints, setMaxPoints] = useState(1000);
  const [hiddenClusters, setHiddenClusters] = useState(() => new Set());
  const [selectedPoint, setSelectedPoint] = useState(null);
  const [explorerOpen, setExplorerOpen] = useState(false);

  const activeConfig = AXIS_MODES[axisMode];

  const sampledScatterData = useMemo(() => {
    if (scatterData.length <= maxPoints) return scatterData;
    const step = scatterData.length / maxPoints;
    const sampled = [];
    for (let i = 0; i < maxPoints; i += 1) {
      sampled.push(scatterData[Math.floor(i * step)]);
    }
    return sampled;
  }, [scatterData, maxPoints]);

  const clusterSeries = useMemo(
    () =>
      clusterDistribution.map((cluster) => ({
        ...cluster,
        points: sampledScatterData
          .filter((point) => point.cluster === cluster.cluster)
          .map((point, idx) => {
            const seed = point.customerId ?? `${cluster.cluster}-${idx}`;
            const r = Number(point.recency || 0);
            const f = Number(point.frequency || 0);
            const jitterR = spreadPoints ? deterministicOffset(seed, 1) * 0.72 : 0;
            const jitterF = spreadPoints ? deterministicOffset(seed, 2) * 0.58 : 0;

            return {
              ...point,
              recency: r,
              frequency: f,
              monetary: Number(point.monetary || 0),
              plotRecency: Math.max(0, r + jitterR),
              plotFrequency: Math.max(0, f + jitterF),
              clusterLabel: cluster.label || cluster.cluster,
              clusterColor: cluster.fill,
            };
          }),
      })),
    [clusterDistribution, sampledScatterData, spreadPoints]
  );

  const visibleSeries = useMemo(
    () =>
      clusterSeries
        .filter((cluster) => !hiddenClusters.has(cluster.cluster))
        .map((cluster) => ({
          ...cluster,
          points: focusDense
            ? cluster.points.filter((pt) => pt.recency <= 90)
            : cluster.points,
        })),
    [clusterSeries, hiddenClusters, focusDense]
  );

  const centroids = useMemo(() => {
    if (!showCentroids) return [];
    return visibleSeries
      .filter((c) => c.points.length > 0)
      .map((cluster) => {
        const count = cluster.points.length;
        const avgX =
          cluster.points.reduce((sum, pt) => sum + Number(pt[activeConfig.xKey] || 0), 0) / count;
        const avgY =
          cluster.points.reduce((sum, pt) => sum + Number(pt[activeConfig.yKey] || 0), 0) / count;
        return {
          cluster: cluster.cluster,
          label: cluster.label,
          fill: cluster.fill,
          x: avgX,
          y: avgY,
        };
      });
  }, [visibleSeries, showCentroids, activeConfig]);

  const totalVisiblePoints = useMemo(
    () => visibleSeries.reduce((sum, c) => sum + c.points.length, 0),
    [visibleSeries]
  );

  const toggleCluster = (clusterId) => {
    setHiddenClusters((prev) => {
      const next = new Set(prev);
      if (next.has(clusterId)) {
        next.delete(clusterId);
      } else {
        if (next.size + 1 >= clusterSeries.length) {
          return new Set();
        }
        next.add(clusterId);
      }
      return next;
    });
  };

  const isolateCluster = (clusterId) => {
    const others = clusterSeries.filter((c) => c.cluster !== clusterId).map((c) => c.cluster);
    const isAlreadyIsolated =
      hiddenClusters.size === others.length && others.every((id) => hiddenClusters.has(id));
    if (isAlreadyIsolated) {
      setHiddenClusters(new Set());
    } else {
      setHiddenClusters(new Set(others));
      const target = clusterSeries.find((c) => c.cluster === clusterId);
      if (focusDense && target && !target.points.some((pt) => pt.recency <= 90)) {
        setFocusDense(false);
      }
    }
  };

  const formatMetric = (_, name, entry) => {
    const pt = entry?.payload;
    if (!pt) return [_, name];
    if (name === "Monetary") return [formatCurrency(pt.monetary), "Monetary"];
    if (name === "Recency (days)") return [`${Number(pt.recency).toFixed(0)} days`, "Recency"];
    if (name === "Frequency") return [Number(pt.frequency).toFixed(0), "Frequency"];
    return [Number(_).toFixed(1), name];
  };

  const controls = (
    <Stack direction="row" spacing={0.85} alignItems="center" flexWrap="wrap" useFlexGap>
      <ToggleButtonGroup
        size="small"
        exclusive
        value={axisMode}
        onChange={(_, val) => val && setAxisMode(val)}
        sx={{
          "& .MuiToggleButton-root": {
            px: 1.1,
            py: 0.35,
            fontSize: 11.5,
            fontWeight: 600,
            borderRadius: "8px !important",
            textTransform: "none",
          },
        }}
      >
        {Object.entries(AXIS_MODES).map(([key, cfg]) => (
          <ToggleButton key={key} value={key}>
            {cfg.label}
          </ToggleButton>
        ))}
      </ToggleButtonGroup>

      <ToggleButtonGroup
        size="small"
        exclusive
        value={maxPoints}
        onChange={(_, val) => val && setMaxPoints(val)}
        sx={{
          "& .MuiToggleButton-root": {
            px: 1,
            py: 0.35,
            fontSize: 11,
            fontWeight: 600,
            borderRadius: "8px !important",
            textTransform: "none",
          },
        }}
      >
        {DENSITY_OPTIONS.map((count) => (
          <ToggleButton key={count} value={count} disabled={scatterData.length < count && count !== 500}>
            {count}
          </ToggleButton>
        ))}
      </ToggleButtonGroup>

      <MuiTooltip title="Add subtle deterministic spread so overlapping integer RFM points are visible">
        <Chip
          size="small"
          clickable
          label="Spread"
          onClick={() => setSpreadPoints((v) => !v)}
          variant={spreadPoints ? "filled" : "outlined"}
          color={spreadPoints ? "primary" : "default"}
          sx={{ height: 27, fontSize: 11, fontWeight: 600, borderRadius: "8px" }}
        />
      </MuiTooltip>

      <MuiTooltip title="Show average cluster centroid markers">
        <Chip
          size="small"
          clickable
          label="Centroids"
          onClick={() => setShowCentroids((v) => !v)}
          variant={showCentroids ? "filled" : "outlined"}
          color={showCentroids ? "primary" : "default"}
          sx={{ height: 27, fontSize: 11, fontWeight: 600, borderRadius: "8px" }}
        />
      </MuiTooltip>

      <Chip
        size="small"
        clickable
        label={focusDense ? "Zoom: R ≤ 90d" : "Focus R ≤ 90d"}
        onClick={() => setFocusDense((v) => !v)}
        variant={focusDense ? "filled" : "outlined"}
        color={focusDense ? "primary" : "default"}
        sx={{ height: 27, fontSize: 11, fontWeight: 600, borderRadius: "8px" }}
      />

      <Button
        size="small"
        variant="outlined"
        startIcon={<OpenInFullRoundedIcon sx={{ fontSize: 14 }} />}
        onClick={() => setExplorerOpen(true)}
        sx={{
          height: 27,
          px: 1.2,
          fontSize: 11,
          fontWeight: 700,
          borderRadius: "8px",
          textTransform: "none",
        }}
      >
        Explore All Points
      </Button>
    </Stack>
  );

  return (
    <ChartCard
      title="RFM Scatter Plot"
      subtitle="Click a segment pill to isolate it, or click any dot to inspect customer RFM metrics."
      action={controls}
      height={410}
    >
      <Stack sx={{ height: "100%" }} spacing={1.1}>
        {/* Interactive Cluster Filter Pills */}
        <Stack direction="row" spacing={0.85} flexWrap="wrap" useFlexGap alignItems="center">
          <Chip
            size="small"
            clickable
            label={`All (${sampledScatterData.length})`}
            onClick={() => setHiddenClusters(new Set())}
            variant={hiddenClusters.size === 0 ? "filled" : "outlined"}
            sx={{ height: 26, fontSize: 11.5, fontWeight: 600, borderRadius: "8px" }}
          />
          {clusterSeries.map((cluster) => {
            const isHidden = hiddenClusters.has(cluster.cluster);
            return (
              <Chip
                key={cluster.cluster}
                size="small"
                clickable
                onClick={() => isolateCluster(cluster.cluster)}
                onDelete={() => toggleCluster(cluster.cluster)}
                label={
                  <Stack direction="row" spacing={0.7} alignItems="center">
                    <Box
                      sx={{
                        width: 8,
                        height: 8,
                        borderRadius: "50%",
                        bgcolor: cluster.fill,
                        opacity: isHidden ? 0.35 : 1,
                      }}
                    />
                    <span>{`${cluster.label} (${cluster.points.length})`}</span>
                  </Stack>
                }
                variant="outlined"
                sx={{
                  height: 26,
                  fontSize: 11.5,
                  fontWeight: 600,
                  borderRadius: "8px",
                  opacity: isHidden ? 0.45 : 1,
                  borderColor: isHidden ? theme.palette.divider : alpha(cluster.fill, 0.45),
                  bgcolor: isHidden ? "transparent" : alpha(cluster.fill, 0.08),
                  "& .MuiChip-deleteIcon": {
                    fontSize: 14,
                    opacity: 0.65,
                  },
                }}
              />
            );
          })}
        </Stack>

        {/* Scatter Chart */}
        <Box sx={{ flexGrow: 1, minHeight: 0, position: "relative" }}>
          {totalVisiblePoints === 0 ? (
            <Stack
              alignItems="center"
              justifyContent="center"
              spacing={1.2}
              sx={{ height: "100%", textAlign: "center", px: 2 }}
            >
              <Typography variant="body2" color="text.secondary">
                No points match the current segment filter{focusDense ? " within Recency ≤ 90 days" : ""}.
              </Typography>
              <Chip
                clickable
                size="small"
                color="primary"
                label="Show Full Range"
                onClick={() => {
                  setFocusDense(false);
                  setHiddenClusters(new Set());
                }}
                sx={{ fontWeight: 600, borderRadius: "8px" }}
              />
            </Stack>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <ScatterChart margin={{ top: 10, right: 18, bottom: 20, left: 6 }}>
                <CartesianGrid {...getReuiGridProps(theme)} />
                <XAxis
                  type="number"
                  dataKey={activeConfig.xKey}
                  name={activeConfig.xName}
                  {...getReuiAxisProps(theme)}
                  domain={focusDense && activeConfig.rawXKey === "recency" ? [0, 90] : ["auto", "auto"]}
                  tickFormatter={(v) =>
                    activeConfig.rawXKey === "monetary"
                      ? new Intl.NumberFormat("en-US", { notation: "compact" }).format(v)
                      : Math.round(v)
                  }
                  label={{
                    value: activeConfig.xName,
                    position: "insideBottom",
                    offset: -10,
                    fill: theme.palette.text.secondary,
                    fontSize: 11.5,
                  }}
                />
                <YAxis
                  type="number"
                  dataKey={activeConfig.yKey}
                  name={activeConfig.yName}
                  {...getReuiAxisProps(theme)}
                  width={58}
                  tickFormatter={(v) =>
                    activeConfig.rawYKey === "monetary"
                      ? new Intl.NumberFormat("en-US", { notation: "compact" }).format(v)
                      : Math.round(v)
                  }
                />
                <ZAxis
                  type="number"
                  dataKey={activeConfig.zKey}
                  range={[14, 68]}
                  name={activeConfig.zName}
                />
                <Tooltip
                  cursor={{ strokeDasharray: "4 4", stroke: alpha(theme.palette.text.secondary, 0.5) }}
                  content={
                    <ReuiTooltip
                      labelFormatter={(_, payload) =>
                        payload?.[0]?.payload?.clusterLabel || "Customer"
                      }
                      valueFormatter={formatMetric}
                    />
                  }
                />
                {visibleSeries.map((cluster) => (
                  <Scatter
                    key={cluster.cluster}
                    name={cluster.label}
                    data={cluster.points}
                    fill={cluster.fill}
                    fillOpacity={0.62}
                    stroke={alpha(cluster.fill, 0.92)}
                    strokeWidth={0.75}
                    isAnimationActive={false}
                    onClick={(point) => {
                      if (point?.payload) {
                        setSelectedPoint(point.payload);
                      }
                    }}
                    style={{ cursor: "pointer" }}
                  />
                ))}
                {centroids.map((c) => (
                  <ReferenceDot
                    key={`centroid-${c.cluster}`}
                    x={c.x}
                    y={c.y}
                    r={7}
                    fill={c.fill}
                    stroke={theme.palette.mode === "dark" ? "#FFFFFF" : "#18181B"}
                    strokeWidth={2.2}
                    ifOverflow="extendDomain"
                  />
                ))}
              </ScatterChart>
            </ResponsiveContainer>
          )}
        </Box>

        {/* Bottom Status / Selected Point Inspector */}
        <Stack
          direction="row"
          justifyContent="space-between"
          alignItems="center"
          flexWrap="wrap"
          spacing={1}
        >
          {selectedPoint ? (
            <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap>
              <Box
                sx={{
                  width: 8,
                  height: 8,
                  borderRadius: "50%",
                  bgcolor: selectedPoint.clusterColor,
                }}
              />
              <Typography variant="caption" sx={{ fontWeight: 700 }}>
                {selectedPoint.clusterLabel}
                {selectedPoint.customerId ? ` · ${selectedPoint.customerId}` : ""}
              </Typography>
              <Typography variant="caption" color="text.secondary">
                {`R: ${selectedPoint.recency}d · F: ${selectedPoint.frequency} · M: ${formatCurrency(selectedPoint.monetary)}`}
              </Typography>
              <Chip
                size="small"
                label="Clear"
                onClick={() => setSelectedPoint(null)}
                sx={{ height: 20, fontSize: 10.5 }}
              />
            </Stack>
          ) : (
            <Typography variant="caption" color="text.secondary">
              {showCentroids ? "Ringed dots mark cluster centroids." : "Click any point to inspect."}
            </Typography>
          )}

          <Typography variant="caption" color="text.secondary">
            Showing {totalVisiblePoints} of {scatterData.length} points
          </Typography>
        </Stack>
      </Stack>

      <RfmFullExplorerModal
        open={explorerOpen}
        onClose={() => setExplorerOpen(false)}
        clusterDistribution={clusterDistribution}
        clusterBy={clusterBy}
        clusterCount={clusterCount}
      />
    </ChartCard>
  );
};

export default RfmScatterCard;
