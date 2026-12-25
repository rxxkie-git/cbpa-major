import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import AddRoundedIcon from "@mui/icons-material/AddRounded";
import CenterFocusStrongRoundedIcon from "@mui/icons-material/CenterFocusStrongRounded";
import CloseRoundedIcon from "@mui/icons-material/CloseRounded";
import RemoveRoundedIcon from "@mui/icons-material/RemoveRounded";
import {
  alpha,
  Box,
  Chip,
  CircularProgress,
  Dialog,
  DialogContent,
  DialogTitle,
  IconButton,
  Stack,
  ToggleButton,
  ToggleButtonGroup,
  Tooltip,
  Typography,
  useTheme,
} from "@mui/material";
import { getAnalysisPoints } from "../../services/api";
import { formatCurrency } from "../../utils/formatters";

const AXIS_MODES = {
  rf: { label: "R vs F", xIdx: 2, yIdx: 3, xLabel: "Recency (days)", yLabel: "Frequency" },
  fm: { label: "F vs M", xIdx: 3, yIdx: 4, xLabel: "Frequency", yLabel: "Monetary" },
  rm: { label: "R vs M", xIdx: 2, yIdx: 4, xLabel: "Recency (days)", yLabel: "Monetary" },
};

const deterministicOffset = (seed, salt) => {
  const str = `${seed ?? ""}-${salt}`;
  let h = 2166136261;
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return ((h >>> 0) % 1000) / 1000 - 0.5;
};

const hexToRgba = (hex, alphaVal) => {
  if (!hex || !hex.startsWith("#") || (hex.length !== 7 && hex.length !== 4)) {
    return `rgba(59, 130, 246, ${alphaVal})`;
  }
  let r;
  let g;
  let b;
  if (hex.length === 4) {
    r = parseInt(hex[1] + hex[1], 16);
    g = parseInt(hex[2] + hex[2], 16);
    b = parseInt(hex[3] + hex[3], 16);
  } else {
    r = parseInt(hex.slice(1, 3), 16);
    g = parseInt(hex.slice(3, 5), 16);
    b = parseInt(hex.slice(5, 7), 16);
  }
  return `rgba(${r}, ${g}, ${b}, ${alphaVal})`;
};

/**
 * Full-screen interactive Canvas scatter explorer capable of rendering 50,000-200,000+
 * customer points with smooth mouse-wheel zoom, click-drag pan, and hover hit-testing.
 */
const RfmFullExplorerModal = ({
  open,
  onClose,
  clusterDistribution = [],
  clusterBy = "default",
  clusterCount = 0,
}) => {
  const theme = useTheme();
  const isDark = theme.palette.mode === "dark";
  const canvasRef = useRef(null);
  const containerRef = useRef(null);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [rawPoints, setRawPoints] = useState([]);
  const [loadedKey, setLoadedKey] = useState("");

  const [axisMode, setAxisMode] = useState("rf");
  const [spreadPoints, setSpreadPoints] = useState(true);
  const [showCentroids, setShowCentroids] = useState(true);
  const [hiddenClusters, setHiddenClusters] = useState(() => new Set());

  // Viewport transform: scale & pan offset in normalized [0..1] data space
  const [view, setView] = useState({ scale: 1, offsetX: 0, offsetY: 0 });
  const [dragState, setDragState] = useState(null);
  const [hovered, setHovered] = useState(null); // { point, screenX, screenY }
  const [pinned, setPinned] = useState(null);

  const requestKey = `${clusterBy}::${clusterCount}`;

  useEffect(() => {
    if (!open) return;
    if (loadedKey === requestKey && rawPoints.length > 0) return;

    let cancelled = false;
    setLoading(true);
    setError("");

    getAnalysisPoints({ clusterBy, clusterCount })
      .then((res) => {
        if (cancelled) return;
        const pts = Array.isArray(res?.points) ? res.points : [];
        setRawPoints(pts);
        setLoadedKey(requestKey);
        setView({ scale: 1, offsetX: 0, offsetY: 0 });
      })
      .catch((err) => {
        if (cancelled) return;
        setError(err?.response?.data?.detail || err?.message || "Failed to load full dataset points.");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [open, requestKey, loadedKey, rawPoints.length, clusterBy, clusterCount]);

  const clusterMetaMap = useMemo(() => {
    const map = new Map();
    clusterDistribution.forEach((c) => {
      map.set(c.cluster, {
        label: c.label || c.cluster,
        fill: c.fill || "#3B82F6",
      });
    });
    return map;
  }, [clusterDistribution]);

  const activeAxis = AXIS_MODES[axisMode];

  // Precompute plotted coordinates and bounds
  const { plottedPoints, bounds, centroids, clusterCounts } = useMemo(() => {
    const counts = new Map();
    const pts = [];
    let minX = Infinity;
    let maxX = -Infinity;
    let minY = Infinity;
    let maxY = -Infinity;

    for (let i = 0; i < rawPoints.length; i += 1) {
      const tuple = rawPoints[i];
      const id = tuple[0];
      const cluster = tuple[1];
      counts.set(cluster, (counts.get(cluster) || 0) + 1);
      if (hiddenClusters.has(cluster)) continue;

      const r = Number(tuple[2] || 0);
      const f = Number(tuple[3] || 0);
      const m = Number(tuple[4] || 0);

      const jR = spreadPoints ? deterministicOffset(id ?? i, 1) * 0.72 : 0;
      const jF = spreadPoints ? deterministicOffset(id ?? i, 2) * 0.58 : 0;

      const xVal =
        activeAxis.xIdx === 2
          ? Math.max(0, r + jR)
          : activeAxis.xIdx === 3
            ? Math.max(0, f + jF)
            : m;
      const yVal =
        activeAxis.yIdx === 2
          ? Math.max(0, r + jR)
          : activeAxis.yIdx === 3
            ? Math.max(0, f + jF)
            : m;

      if (xVal < minX) minX = xVal;
      if (xVal > maxX) maxX = xVal;
      if (yVal < minY) minY = yVal;
      if (yVal > maxY) maxY = yVal;

      pts.push({ id, cluster, r, f, m, x: xVal, y: yVal });
    }

    if (!Number.isFinite(minX)) {
      minX = 0;
      maxX = 1;
      minY = 0;
      maxY = 1;
    }

    const padX = (maxX - minX || 1) * 0.05;
    const padY = (maxY - minY || 1) * 0.06;
    const b = {
      minX: Math.max(0, minX - padX),
      maxX: maxX + padX,
      minY: Math.max(0, minY - padY),
      maxY: maxY + padY,
    };

    const centroidMap = new Map();
    if (showCentroids) {
      for (let i = 0; i < pts.length; i += 1) {
        const p = pts[i];
        const acc = centroidMap.get(p.cluster) || { sumX: 0, sumY: 0, n: 0 };
        acc.sumX += p.x;
        acc.sumY += p.y;
        acc.n += 1;
        centroidMap.set(p.cluster, acc);
      }
    }

    const centroidList = Array.from(centroidMap.entries()).map(([cluster, acc]) => ({
      cluster,
      x: acc.sumX / acc.n,
      y: acc.sumY / acc.n,
      fill: clusterMetaMap.get(cluster)?.fill || "#3B82F6",
    }));

    return { plottedPoints: pts, bounds: b, centroids: centroidList, clusterCounts: counts };
  }, [rawPoints, hiddenClusters, spreadPoints, activeAxis, showCentroids, clusterMetaMap]);

  const PAD = { left: 64, right: 24, top: 20, bottom: 44 };

  const dataToScreen = useCallback(
    (xVal, yVal, width, height) => {
      const plotW = Math.max(1, width - PAD.left - PAD.right);
      const plotH = Math.max(1, height - PAD.top - PAD.bottom);
      const normX = (xVal - bounds.minX) / (bounds.maxX - bounds.minX || 1);
      const normY = (yVal - bounds.minY) / (bounds.maxY - bounds.minY || 1);

      const sx = PAD.left + (normX * view.scale + view.offsetX) * plotW;
      const sy = PAD.top + ((1 - normY) * view.scale + view.offsetY) * plotH;
      return [sx, sy];
    },
    [bounds, view]
  );

  // Draw canvas whenever points, bounds, view, or size change
  const drawCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container) return;

    const rect = container.getBoundingClientRect();
    const width = Math.max(300, Math.floor(rect.width));
    const height = Math.max(260, Math.floor(rect.height));
    const dpr = window.devicePixelRatio || 1;

    if (canvas.width !== width * dpr || canvas.height !== height * dpr) {
      canvas.width = width * dpr;
      canvas.height = height * dpr;
    }

    const ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);

    const plotW = Math.max(1, width - PAD.left - PAD.right);
    const plotH = Math.max(1, height - PAD.top - PAD.bottom);

    // Draw gridlines & axis ticks
    const gridColor = isDark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.08)";
    const textColor = isDark ? "#a1a1aa" : "#52525b";
    ctx.font = "11px Manrope, sans-serif";
    ctx.lineWidth = 1;

    const ticks = 5;
    for (let t = 0; t <= ticks; t += 1) {
      const frac = t / ticks;
      const gy = PAD.top + frac * plotH;
      ctx.strokeStyle = gridColor;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(PAD.left, gy);
      ctx.lineTo(width - PAD.right, gy);
      ctx.stroke();

      // Inverse transform for Y label
      const normY = 1 - (frac - view.offsetY) / view.scale;
      const yVal = bounds.minY + normY * (bounds.maxY - bounds.minY);
      ctx.fillStyle = textColor;
      ctx.textAlign = "right";
      ctx.textBaseline = "middle";
      const yStr =
        activeAxis.yIdx === 4
          ? new Intl.NumberFormat("en-US", { notation: "compact" }).format(yVal)
          : Math.round(yVal).toString();
      ctx.fillText(yStr, PAD.left - 8, gy);

      const gx = PAD.left + frac * plotW;
      const normX = (frac - view.offsetX) / view.scale;
      const xVal = bounds.minX + normX * (bounds.maxX - bounds.minX);
      ctx.textAlign = "center";
      ctx.textBaseline = "top";
      const xStr =
        activeAxis.xIdx === 4
          ? new Intl.NumberFormat("en-US", { notation: "compact" }).format(xVal)
          : Math.round(xVal).toString();
      ctx.fillText(xStr, gx, height - PAD.bottom + 8);
    }
    ctx.setLineDash([]);

    // Axis title
    ctx.fillStyle = textColor;
    ctx.textAlign = "center";
    ctx.fillText(activeAxis.xLabel, PAD.left + plotW / 2, height - 16);

    // Clip to plot area
    ctx.save();
    ctx.beginPath();
    ctx.rect(PAD.left, PAD.top, plotW, plotH);
    ctx.clip();

    // Scale dot radius subtly with zoom and dataset size
    const baseRadius = plottedPoints.length > 25000 ? 1.75 : plottedPoints.length > 5000 ? 2.2 : 3.0;
    const dotRadius = Math.min(5.5, baseRadius * (1 + Math.log2(view.scale) * 0.35));
    const dotAlpha = plottedPoints.length > 25000 ? 0.38 : 0.52;

    // Group fillStyle changes by cluster for faster canvas batching
    const byCluster = new Map();
    for (let i = 0; i < plottedPoints.length; i += 1) {
      const pt = plottedPoints[i];
      let arr = byCluster.get(pt.cluster);
      if (!arr) {
        arr = [];
        byCluster.set(pt.cluster, arr);
      }
      arr.push(pt);
    }

    byCluster.forEach((pts, cluster) => {
      const fillHex = clusterMetaMap.get(cluster)?.fill || "#3B82F6";
      ctx.fillStyle = hexToRgba(fillHex, dotAlpha);
      ctx.beginPath();
      for (let i = 0; i < pts.length; i += 1) {
        const pt = pts[i];
        const [sx, sy] = dataToScreen(pt.x, pt.y, width, height);
        if (sx < PAD.left - 8 || sx > width - PAD.right + 8 || sy < PAD.top - 8 || sy > height - PAD.bottom + 8) {
          continue;
        }
        ctx.moveTo(sx + dotRadius, sy);
        ctx.arc(sx, sy, dotRadius, 0, Math.PI * 2);
      }
      ctx.fill();
    });

    // Draw centroids
    if (showCentroids) {
      centroids.forEach((c) => {
        const [sx, sy] = dataToScreen(c.x, c.y, width, height);
        ctx.beginPath();
        ctx.arc(sx, sy, 7, 0, Math.PI * 2);
        ctx.fillStyle = c.fill;
        ctx.fill();
        ctx.lineWidth = 2.4;
        ctx.strokeStyle = isDark ? "#FFFFFF" : "#18181B";
        ctx.stroke();
      });
    }

    // Highlight hovered or pinned point
    const activeHighlight = hovered?.point || pinned;
    if (activeHighlight) {
      const [sx, sy] = dataToScreen(activeHighlight.x, activeHighlight.y, width, height);
      ctx.beginPath();
      ctx.arc(sx, sy, Math.max(6, dotRadius + 3), 0, Math.PI * 2);
      ctx.strokeStyle = isDark ? "#FFFFFF" : "#18181B";
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    ctx.restore();
  }, [
    plottedPoints,
    bounds,
    view,
    isDark,
    activeAxis,
    clusterMetaMap,
    dataToScreen,
    showCentroids,
    centroids,
    hovered,
    pinned,
  ]);

  useEffect(() => {
    if (!open) return;
    const raf = requestAnimationFrame(drawCanvas);
    return () => cancelAnimationFrame(raf);
  }, [open, drawCanvas]);

  useEffect(() => {
    if (!open || !containerRef.current) return undefined;
    const observer = new ResizeObserver(() => drawCanvas());
    observer.observe(containerRef.current);
    return () => observer.disconnect();
  }, [open, drawCanvas]);

  const handleWheel = (e) => {
    e.preventDefault();
    const container = containerRef.current;
    if (!container) return;
    const rect = container.getBoundingClientRect();
    const plotW = Math.max(1, rect.width - PAD.left - PAD.right);
    const plotH = Math.max(1, rect.height - PAD.top - PAD.bottom);

    const mouseX = (e.clientX - rect.left - PAD.left) / plotW;
    const mouseY = (e.clientY - rect.top - PAD.top) / plotH;

    const zoomFactor = e.deltaY < 0 ? 1.22 : 1 / 1.22;
    setView((prev) => {
      const nextScale = Math.min(40, Math.max(1, prev.scale * zoomFactor));
      if (nextScale === 1) return { scale: 1, offsetX: 0, offsetY: 0 };
      const ratio = nextScale / prev.scale;
      return {
        scale: nextScale,
        offsetX: mouseX - (mouseX - prev.offsetX) * ratio,
        offsetY: mouseY - (mouseY - prev.offsetY) * ratio,
      };
    });
  };

  const handleMouseDown = (e) => {
    setDragState({ startX: e.clientX, startY: e.clientY, origX: view.offsetX, origY: view.offsetY, moved: false });
  };

  const handleMouseMove = (e) => {
    const container = containerRef.current;
    if (!container) return;
    const rect = container.getBoundingClientRect();
    const plotW = Math.max(1, rect.width - PAD.left - PAD.right);
    const plotH = Math.max(1, rect.height - PAD.top - PAD.bottom);

    if (dragState) {
      const dx = e.clientX - dragState.startX;
      const dy = e.clientY - dragState.startY;
      const moved = dragState.moved || Math.abs(dx) > 3 || Math.abs(dy) > 3;
      if (moved !== dragState.moved) {
        setDragState((prev) => (prev ? { ...prev, moved: true } : null));
      }
      setView((prev) => ({
        ...prev,
        offsetX: dragState.origX + dx / plotW,
        offsetY: dragState.origY + dy / plotH,
      }));
      setHovered(null);
      return;
    }

    // Hit-test nearest point within 10px
    const mx = e.clientX - rect.left;
    const my = e.clientY - rect.top;
    let best = null;
    let bestDistSq = 100; // 10px radius

    for (let i = 0; i < plottedPoints.length; i += 1) {
      const pt = plottedPoints[i];
      const [sx, sy] = dataToScreen(pt.x, pt.y, rect.width, rect.height);
      const dSq = (sx - mx) * (sx - mx) + (sy - my) * (sy - my);
      if (dSq < bestDistSq) {
        bestDistSq = dSq;
        best = pt;
      }
    }

    if (best) {
      setHovered({ point: best, screenX: mx, screenY: my });
    } else if (hovered) {
      setHovered(null);
    }
  };

  const handleMouseUp = () => {
    if (dragState && !dragState.moved && hovered?.point) {
      setPinned(hovered.point);
    }
    setDragState(null);
  };

  const zoomStep = (factor) => {
    setView((prev) => {
      const nextScale = Math.min(40, Math.max(1, prev.scale * factor));
      if (nextScale === 1) return { scale: 1, offsetX: 0, offsetY: 0 };
      const ratio = nextScale / prev.scale;
      return {
        scale: nextScale,
        offsetX: 0.5 - (0.5 - prev.offsetX) * ratio,
        offsetY: 0.5 - (0.5 - prev.offsetY) * ratio,
      };
    });
  };

  const isolateCluster = (clusterId) => {
    const others = clusterDistribution.filter((c) => c.cluster !== clusterId).map((c) => c.cluster);
    const isAlreadyIsolated =
      hiddenClusters.size === others.length && others.every((id) => hiddenClusters.has(id));
    setHiddenClusters(isAlreadyIsolated ? new Set() : new Set(others));
  };

  const toggleCluster = (clusterId) => {
    setHiddenClusters((prev) => {
      const next = new Set(prev);
      if (next.has(clusterId)) {
        next.delete(clusterId);
      } else {
        if (next.size + 1 >= clusterDistribution.length) return new Set();
        next.add(clusterId);
      }
      return next;
    });
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      fullWidth
      maxWidth="xl"
      PaperProps={{
        sx: {
          height: "88vh",
          borderRadius: "22px",
          display: "flex",
          flexDirection: "column",
          overflow: "hidden",
        },
      }}
    >
      <DialogTitle sx={{ pb: 1.2 }}>
        <Stack direction="row" justifyContent="space-between" alignItems="center" flexWrap="wrap" gap={1.5}>
          <Box>
            <Stack direction="row" spacing={1} alignItems="center">
              <Typography variant="h6" sx={{ fontWeight: 700 }}>
                Full-Dataset RFM Scatter Explorer
              </Typography>
              <Chip
                size="small"
                label={`${plottedPoints.length.toLocaleString()} / ${rawPoints.length.toLocaleString()} points`}
                color="primary"
                sx={{ height: 22, fontSize: 11.5, fontWeight: 700, borderRadius: "8px" }}
              />
            </Stack>
            <Typography variant="caption" color="text.secondary">
              Scroll to zoom in closely, drag to pan, and hover or click any point to inspect customer metrics.
            </Typography>
          </Box>

          <Stack direction="row" spacing={1} alignItems="center" flexWrap="wrap" useFlexGap>
            <ToggleButtonGroup
              size="small"
              exclusive
              value={axisMode}
              onChange={(_, v) => {
                if (v) {
                  setAxisMode(v);
                  setView({ scale: 1, offsetX: 0, offsetY: 0 });
                }
              }}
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
              {Object.entries(AXIS_MODES).map(([k, cfg]) => (
                <ToggleButton key={k} value={k}>
                  {cfg.label}
                </ToggleButton>
              ))}
            </ToggleButtonGroup>

            <Chip
              size="small"
              clickable
              label="Spread"
              onClick={() => setSpreadPoints((v) => !v)}
              variant={spreadPoints ? "filled" : "outlined"}
              color={spreadPoints ? "primary" : "default"}
              sx={{ height: 28, fontSize: 11.5, fontWeight: 600, borderRadius: "8px" }}
            />
            <Chip
              size="small"
              clickable
              label="Centroids"
              onClick={() => setShowCentroids((v) => !v)}
              variant={showCentroids ? "filled" : "outlined"}
              color={showCentroids ? "primary" : "default"}
              sx={{ height: 28, fontSize: 11.5, fontWeight: 600, borderRadius: "8px" }}
            />

            <Stack direction="row" spacing={0.5} alignItems="center">
              <Tooltip title="Zoom out">
                <IconButton size="small" onClick={() => zoomStep(1 / 1.4)}>
                  <RemoveRoundedIcon fontSize="small" />
                </IconButton>
              </Tooltip>
              <Typography variant="caption" sx={{ minWidth: 38, textAlign: "center", fontWeight: 700 }}>
                {`${view.scale.toFixed(1)}x`}
              </Typography>
              <Tooltip title="Zoom in">
                <IconButton size="small" onClick={() => zoomStep(1.4)}>
                  <AddRoundedIcon fontSize="small" />
                </IconButton>
              </Tooltip>
              <Tooltip title="Reset zoom & pan">
                <IconButton size="small" onClick={() => setView({ scale: 1, offsetX: 0, offsetY: 0 })}>
                  <CenterFocusStrongRoundedIcon fontSize="small" />
                </IconButton>
              </Tooltip>
            </Stack>

            <IconButton onClick={onClose} aria-label="Close full scatter explorer">
              <CloseRoundedIcon />
            </IconButton>
          </Stack>
        </Stack>

        {/* Segment Filter Pills */}
        <Stack direction="row" spacing={0.85} flexWrap="wrap" useFlexGap alignItems="center" sx={{ mt: 1.25 }}>
          <Chip
            size="small"
            clickable
            label={`All (${rawPoints.length.toLocaleString()})`}
            onClick={() => setHiddenClusters(new Set())}
            variant={hiddenClusters.size === 0 ? "filled" : "outlined"}
            sx={{ height: 26, fontSize: 11.5, fontWeight: 600, borderRadius: "8px" }}
          />
          {clusterDistribution.map((cluster) => {
            const isHidden = hiddenClusters.has(cluster.cluster);
            const count = clusterCounts.get(cluster.cluster) || 0;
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
                    <span>{`${cluster.label} (${count.toLocaleString()})`}</span>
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
                  "& .MuiChip-deleteIcon": { fontSize: 14, opacity: 0.65 },
                }}
              />
            );
          })}
        </Stack>
      </DialogTitle>

      <DialogContent sx={{ flexGrow: 1, display: "flex", flexDirection: "column", pt: 0, pb: 2, overflow: "hidden" }}>
        <Box
          ref={containerRef}
          onWheel={handleWheel}
          onMouseDown={handleMouseDown}
          onMouseMove={handleMouseMove}
          onMouseUp={handleMouseUp}
          onMouseLeave={() => {
            setDragState(null);
            setHovered(null);
          }}
          sx={{
            flexGrow: 1,
            position: "relative",
            borderRadius: "16px",
            border: `1px solid ${theme.palette.divider}`,
            bgcolor: isDark ? "#111114" : "#fafafa",
            cursor: dragState ? "grabbing" : hovered ? "pointer" : "grab",
            overflow: "hidden",
          }}
        >
          {loading ? (
            <Stack alignItems="center" justifyContent="center" spacing={1.5} sx={{ height: "100%" }}>
              <CircularProgress size={32} />
              <Typography variant="body2" color="text.secondary">
                Loading all dataset points...
              </Typography>
            </Stack>
          ) : error ? (
            <Stack alignItems="center" justifyContent="center" sx={{ height: "100%", px: 3 }}>
              <Typography variant="body2" color="error.main">
                {error}
              </Typography>
            </Stack>
          ) : (
            <canvas
              ref={canvasRef}
              style={{ width: "100%", height: "100%", display: "block" }}
            />
          )}

          {/* Hover Tooltip */}
          {hovered && !dragState ? (
            <Box
              sx={{
                position: "absolute",
                left: Math.min(hovered.screenX + 14, (containerRef.current?.clientWidth || 500) - 200),
                top: Math.max(10, hovered.screenY - 95),
                pointerEvents: "none",
                minWidth: 170,
                px: 1.4,
                py: 1,
                borderRadius: "12px",
                bgcolor: isDark ? alpha("#09090B", 0.94) : alpha("#FFFFFF", 0.96),
                border: `1px solid ${theme.palette.divider}`,
                boxShadow: "0 12px 28px rgba(0,0,0,0.32)",
              }}
            >
              <Stack direction="row" spacing={0.8} alignItems="center" sx={{ mb: 0.5 }}>
                <Box
                  sx={{
                    width: 8,
                    height: 8,
                    borderRadius: "50%",
                    bgcolor: clusterMetaMap.get(hovered.point.cluster)?.fill || "#3B82F6",
                  }}
                />
                <Typography sx={{ fontSize: 12, fontWeight: 700 }}>
                  {clusterMetaMap.get(hovered.point.cluster)?.label || hovered.point.cluster}
                </Typography>
              </Stack>
              <Typography sx={{ fontSize: 11.5, color: "text.secondary" }}>
                {`Recency: ${hovered.point.r} days`}
              </Typography>
              <Typography sx={{ fontSize: 11.5, color: "text.secondary" }}>
                {`Frequency: ${hovered.point.f}`}
              </Typography>
              <Typography sx={{ fontSize: 11.5, color: "text.secondary" }}>
                {`Monetary: ${formatCurrency(hovered.point.m)}`}
              </Typography>
            </Box>
          ) : null}
        </Box>

        {pinned ? (
          <Stack direction="row" spacing={1.2} alignItems="center" sx={{ mt: 1 }}>
            <Box
              sx={{
                width: 9,
                height: 9,
                borderRadius: "50%",
                bgcolor: clusterMetaMap.get(pinned.cluster)?.fill || "#3B82F6",
              }}
            />
            <Typography variant="caption" sx={{ fontWeight: 700 }}>
              {clusterMetaMap.get(pinned.cluster)?.label || pinned.cluster}
              {pinned.id ? ` · ${pinned.id}` : ""}
            </Typography>
            <Typography variant="caption" color="text.secondary">
              {`Recency: ${pinned.r}d · Frequency: ${pinned.f} · Monetary: ${formatCurrency(pinned.m)}`}
            </Typography>
            <Chip size="small" label="Clear" onClick={() => setPinned(null)} sx={{ height: 20, fontSize: 10.5 }} />
          </Stack>
        ) : null}
      </DialogContent>
    </Dialog>
  );
};

export default RfmFullExplorerModal;
