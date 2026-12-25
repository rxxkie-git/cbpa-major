import BoltRoundedIcon from "@mui/icons-material/BoltRounded";
import CalendarMonthRoundedIcon from "@mui/icons-material/CalendarMonthRounded";
import CheckCircleRoundedIcon from "@mui/icons-material/CheckCircleRounded";
import CloudUploadRoundedIcon from "@mui/icons-material/CloudUploadRounded";
import DownloadRoundedIcon from "@mui/icons-material/DownloadRounded";
import PeopleRoundedIcon from "@mui/icons-material/PeopleRounded";
import ShoppingCartRoundedIcon from "@mui/icons-material/ShoppingCartRounded";
import SpeedRoundedIcon from "@mui/icons-material/SpeedRounded";
import TableChartRoundedIcon from "@mui/icons-material/TableChartRounded";
import VerifiedRoundedIcon from "@mui/icons-material/VerifiedRounded";
import VisibilityRoundedIcon from "@mui/icons-material/VisibilityRounded";
import {
  alpha,
  Box,
  Button,
  Chip,
  CircularProgress,
  Collapse,
  Divider,
  Grid,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  Typography,
  useTheme,
} from "@mui/material";
import { useState } from "react";
import { Link as RouterLink, useNavigate } from "react-router-dom";
import UploadZone from "./UploadZone";
import {
  downloadOrderSampleDataset,
  quickLoadOrdersDataset,
  uploadOrderDataset,
} from "../services/api";
import { formatNumber } from "../utils/formatters";

const uploadChecklist = [
  {
    title: "Accepted formats",
    detail: "CSV, TSV, XLS, and XLSX order files are validated and parsed.",
    icon: TableChartRoundedIcon,
  },
  {
    title: "Vectorized ingestion engine",
    detail: "High-throughput pandas C-parser ingests 89,000+ orders in <0.3s (over 300,000 rows/second).",
    icon: SpeedRoundedIcon,
  },
  {
    title: "Instant RFM & transaction indexing",
    detail: "Order purchase timestamps, customer identifiers, delivery statuses, and totals are immediately indexed.",
    icon: CloudUploadRoundedIcon,
  },
];

const statusColorMap = {
  delivered: "success",
  shipped: "primary",
  processing: "info",
  invoiced: "secondary",
  canceled: "error",
  cancelled: "error",
  unavailable: "warning",
  approved: "success",
};

const sampleOrderDatasets = [
  { file: "orders_10k.csv", label: "10k Sample", rowsLabel: "10,000 rows" },
  { file: "orders_50k.csv", label: "50k Sample", rowsLabel: "50,000 rows" },
  { file: "orders_100k.csv", label: "100k Sample", rowsLabel: "100,000 rows" },
  { file: "df_Orders.csv", label: "df_Orders", rowsLabel: "89,316 rows" },
];

const OrderUploadTab = () => {
  const theme = useTheme();
  const navigate = useNavigate();

  const [file, setFile] = useState(null);
  const [isUploading, setIsUploading] = useState(false);
  const [loadingSample, setLoadingSample] = useState(null);
  const [downloadingSample, setDownloadingSample] = useState(null);
  const [uploadStatus, setUploadStatus] = useState("");
  const [error, setError] = useState("");
  const [response, setResponse] = useState(null);
  const [showPreview, setShowPreview] = useState(false);

  const handleFileSelect = (selected) => {
    if (!selected) {
      setFile(null);
      setResponse(null);
      setUploadStatus("");
      setError("");
      return;
    }
    const fileList = Array.isArray(selected) ? selected : [selected];
    const invalidFile = fileList.find(
      (f) => !/\.(csv|tsv|xls|xlsx)$/i.test(f.name)
    );

    if (invalidFile) {
      setError(`File "${invalidFile.name}" is not supported. Please upload CSV, TSV, XLS, or XLSX files.`);
      setFile(null);
      return;
    }

    setFile(Array.isArray(selected) ? selected[0] : selected);
    setResponse(null);
    setUploadStatus("");
    setError("");
  };

  const handleUpload = async () => {
    if (!file) {
      setError("Select an orders dataset before uploading.");
      return;
    }

    setIsUploading(true);
    setError("");
    setUploadStatus("Ingesting & parsing orders with high-speed C-engine...");

    try {
      const result = await uploadOrderDataset(file);
      setResponse(result);
      setUploadStatus(result.message || "Orders dataset ingested successfully.");
    } catch (uploadError) {
      setError(
        uploadError?.response?.data?.detail ||
          uploadError?.message ||
          "Upload failed. Please try again."
      );
    } finally {
      setIsUploading(false);
    }
  };

  const handleQuickLoad = async (datasetName = "df_Orders.csv") => {
    setLoadingSample(datasetName);
    setError("");
    setUploadStatus(`Directly streaming ${datasetName} from server dataset folder...`);

    try {
      const result = await quickLoadOrdersDataset(datasetName);
      setResponse(result);
      setUploadStatus(result.message || `${datasetName} loaded successfully.`);
    } catch (quickError) {
      setError(
        quickError?.response?.data?.detail ||
          quickError?.message ||
          `Failed to load ${datasetName} from dataset folder.`
      );
    } finally {
      setLoadingSample(null);
    }
  };

  const handleDownloadSample = async (datasetName) => {
    setDownloadingSample(datasetName);
    setError("");
    try {
      await downloadOrderSampleDataset(datasetName);
    } catch (dlError) {
      setError(
        dlError?.response?.data?.detail ||
          dlError?.message ||
          `Failed to download ${datasetName}.`
      );
    } finally {
      setDownloadingSample(null);
    }
  };

  const stats = response?.stats;
  const previewRows = response?.preview?.sample || [];
  const previewColumns =
    stats?.columns && stats.columns.length > 0
      ? stats.columns
      : previewRows[0]
      ? Object.keys(previewRows[0])
      : [];
  const isBusy = Boolean(loadingSample) || isUploading;

  return (
    <Grid container spacing={3}>
      {/* 1-Click Sample Datasets & Fast Ingest Card */}
      <Grid item xs={12}>
        <Paper
          sx={{
            p: 2.5,
            background: alpha(theme.palette.primary.main, 0.05),
            border: "1px solid",
            borderColor: alpha(theme.palette.primary.main, 0.2),
            borderRadius: 3.5,
          }}
        >
          <Stack
            direction={{ xs: "column", md: "row" }}
            alignItems={{ xs: "flex-start", md: "center" }}
            justifyContent="space-between"
            spacing={2}
          >
            <Stack direction="row" spacing={2} alignItems="center">
              <Box
                sx={{
                  width: 48,
                  height: 48,
                  borderRadius: "16px",
                  display: "grid",
                  placeItems: "center",
                  backgroundColor: alpha(theme.palette.warning.main, 0.16),
                  color: theme.palette.warning.main,
                  flexShrink: 0,
                }}
              >
                <BoltRoundedIcon sx={{ fontSize: 28 }} />
              </Box>
              <Box>
                <Typography variant="subtitle1" sx={{ fontWeight: 800 }}>
                  Sample Orders CSV Datasets (10k / 50k / 100k) & Instant Ingest
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  Load a sample orders CSV directly from <code>dataset/</code> or download one to test manual CSV upload below.
                </Typography>
              </Box>
            </Stack>
          </Stack>

          <Stack
            direction="row"
            spacing={1.2}
            flexWrap="wrap"
            useFlexGap
            sx={{ mt: 2 }}
          >
            {sampleOrderDatasets.map((sample) => {
              const isThisLoading = loadingSample === sample.file;
              const isThisDownloading = downloadingSample === sample.file;
              return (
                <Stack
                  key={sample.file}
                  direction="row"
                  spacing={0.5}
                  alignItems="center"
                >
                  <Button
                    variant={sample.file === "df_Orders.csv" ? "outlined" : "contained"}
                    color="primary"
                    size="small"
                    disabled={isBusy}
                    startIcon={
                      isThisLoading ? (
                        <CircularProgress size={14} color="inherit" />
                      ) : (
                        <BoltRoundedIcon fontSize="small" />
                      )
                    }
                    onClick={() => handleQuickLoad(sample.file)}
                    sx={{
                      fontWeight: 700,
                      borderRadius: "10px",
                      textTransform: "none",
                    }}
                  >
                    {isThisLoading ? "Ingesting..." : `${sample.label} (${sample.rowsLabel})`}
                  </Button>
                  <Button
                    variant="outlined"
                    color="inherit"
                    size="small"
                    disabled={Boolean(downloadingSample)}
                    onClick={() => handleDownloadSample(sample.file)}
                    title={`Download ${sample.file}`}
                    sx={{
                      minWidth: 34,
                      px: 1,
                      borderRadius: "10px",
                      borderColor: "divider",
                    }}
                  >
                    {isThisDownloading ? (
                      <CircularProgress size={14} color="inherit" />
                    ) : (
                      <DownloadRoundedIcon fontSize="small" />
                    )}
                  </Button>
                </Stack>
              );
            })}
          </Stack>
        </Paper>
      </Grid>

      {/* Main Upload Zone */}
      <Grid item xs={12} lg={7}>
        <UploadZone
          file={file}
          isUploading={isUploading}
          uploadStatus={uploadStatus}
          error={error}
          onFileSelect={handleFileSelect}
          onUpload={handleUpload}
          endpointLabel="/upload-orders"
          title="Drag and drop your orders dataset here"
          description="Upload df_Orders.csv or any CSV/XLSX order export containing order_id, customer_id, timestamp, and status."
          uploadButtonLabel="Upload & Ingest Orders"
        />
      </Grid>

      {/* Upload Checklist & Info */}
      <Grid item xs={12} lg={5}>
        <div className="dh-card" style={{ height: "100%" }}>
          <div className="dh-card__inner" style={{ height: "100%" }}>
            <Typography sx={{ fontSize: 16, fontWeight: 620, letterSpacing: "-0.02em" }}>
              Orders ingestion workflow
            </Typography>
            <Typography className="dh-muted" sx={{ fontSize: 13, mt: 0.7, lineHeight: 1.45 }}>
              Orders dataset connects customer transaction frequencies, recency intervals, order fulfillment statuses, and basket totals into real-time operational views.
            </Typography>

            <Stack spacing={1} sx={{ mt: 2 }}>
              {uploadChecklist.map((item) => {
                const Icon = item.icon;

                return (
                  <div key={item.title} className="dh-checklist-item">
                    <Icon sx={{ color: "var(--ag-folder)", fontSize: 20, mt: 0.2 }} />
                    <Box>
                      <Typography sx={{ fontSize: 13.5, fontWeight: 600 }}>
                        {item.title}
                      </Typography>
                      <Typography className="dh-muted" sx={{ fontSize: 12.5, mt: 0.35, lineHeight: 1.4 }}>
                        {item.detail}
                      </Typography>
                    </Box>
                  </div>
                );
              })}
            </Stack>
          </div>
        </div>
      </Grid>

      {/* Success Metrics Banner */}
      {response && stats ? (
        <Grid item xs={12}>
          <Paper sx={{ p: 3, borderRadius: 3.5 }}>
            <Stack
              direction={{ xs: "column", md: "row" }}
              spacing={2}
              alignItems={{ xs: "flex-start", md: "center" }}
              justifyContent="space-between"
              sx={{ mb: 3 }}
            >
              <Stack direction="row" spacing={1.5} alignItems="center">
                <CheckCircleRoundedIcon color="success" sx={{ fontSize: 38 }} />
                <Box>
                  <Typography variant="h6" sx={{ fontWeight: 800 }}>
                    Orders Ingested Successfully
                  </Typography>
                  <Typography variant="body2" color="text.secondary" sx={{ mt: 0.4 }}>
                    {response.uploadMeta?.fileName} — processed in <strong>{stats.durationMs}ms</strong> at <strong>{stats.throughput}</strong>
                  </Typography>
                </Box>
              </Stack>

              <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5}>
                <Button
                  component={RouterLink}
                  to="/orders"
                  variant="contained"
                  startIcon={<ShoppingCartRoundedIcon />}
                  sx={{ borderRadius: "10px", fontWeight: 700 }}
                >
                  View In Orders Dashboard
                </Button>
                <Button
                  component={RouterLink}
                  to="/dashboard"
                  variant="outlined"
                  sx={{ borderRadius: "10px" }}
                >
                  Customer Analytics
                </Button>
                <Button
                  variant="outlined"
                  color="secondary"
                  startIcon={<VisibilityRoundedIcon />}
                  onClick={() => setShowPreview((prev) => !prev)}
                  sx={{ borderRadius: "10px" }}
                >
                  {showPreview ? "Hide Preview" : "Inspect Records"}
                </Button>
              </Stack>
            </Stack>

            <Divider sx={{ mb: 3 }} />

            {/* Quick Metrics Grid */}
            <Grid container spacing={2.5}>
              <Grid item xs={6} sm={3}>
                <Paper
                  variant="outlined"
                  sx={{ p: 2, borderRadius: 2.5, backgroundColor: alpha(theme.palette.primary.main, 0.03) }}
                >
                  <Stack direction="row" spacing={1} alignItems="center" color="text.secondary">
                    <ShoppingCartRoundedIcon fontSize="small" color="primary" />
                    <Typography variant="caption" sx={{ fontWeight: 700 }}>
                      TOTAL ORDERS
                    </Typography>
                  </Stack>
                  <Typography variant="h5" sx={{ mt: 1, fontWeight: 800 }}>
                    {formatNumber(stats.totalOrders)}
                  </Typography>
                </Paper>
              </Grid>

              <Grid item xs={6} sm={3}>
                <Paper
                  variant="outlined"
                  sx={{ p: 2, borderRadius: 2.5, backgroundColor: alpha(theme.palette.success.main, 0.03) }}
                >
                  <Stack direction="row" spacing={1} alignItems="center" color="text.secondary">
                    <PeopleRoundedIcon fontSize="small" color="success" />
                    <Typography variant="caption" sx={{ fontWeight: 700 }}>
                      UNIQUE CUSTOMERS
                    </Typography>
                  </Stack>
                  <Typography variant="h5" sx={{ mt: 1, fontWeight: 800 }}>
                    {formatNumber(stats.uniqueCustomers)}
                  </Typography>
                </Paper>
              </Grid>

              <Grid item xs={6} sm={3}>
                <Paper
                  variant="outlined"
                  sx={{ p: 2, borderRadius: 2.5, backgroundColor: alpha(theme.palette.info.main, 0.03) }}
                >
                  <Stack direction="row" spacing={1} alignItems="center" color="text.secondary">
                    <CalendarMonthRoundedIcon fontSize="small" color="info" />
                    <Typography variant="caption" sx={{ fontWeight: 700 }}>
                      DATE RANGE
                    </Typography>
                  </Stack>
                  <Typography variant="body2" sx={{ mt: 1.2, fontWeight: 700 }}>
                    {stats.dateRange?.min || "N/A"} → {stats.dateRange?.max || "N/A"}
                  </Typography>
                </Paper>
              </Grid>

              <Grid item xs={6} sm={3}>
                <Paper
                  variant="outlined"
                  sx={{ p: 2, borderRadius: 2.5, backgroundColor: alpha(theme.palette.warning.main, 0.03) }}
                >
                  <Stack direction="row" spacing={1} alignItems="center" color="text.secondary">
                    <SpeedRoundedIcon fontSize="small" color="warning" />
                    <Typography variant="caption" sx={{ fontWeight: 700 }}>
                      INGESTION SPEED
                    </Typography>
                  </Stack>
                  <Typography variant="h6" sx={{ mt: 0.8, fontWeight: 800, color: "warning.main" }}>
                    {stats.throughput}
                  </Typography>
                </Paper>
              </Grid>
            </Grid>

            {/* Status Breakdown Chips */}
            {stats.statusBreakdown && Object.keys(stats.statusBreakdown).length > 0 ? (
              <Box sx={{ mt: 3 }}>
                <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 1.2 }}>
                  Order Status Breakdown:
                </Typography>
                <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap>
                  {Object.entries(stats.statusBreakdown).map(([statusName, count]) => {
                    const color = statusColorMap[statusName.toLowerCase()] || "default";
                    return (
                      <Chip
                        key={statusName}
                        label={`${statusName}: ${formatNumber(count)}`}
                        color={color}
                        variant="outlined"
                        size="small"
                        sx={{ fontWeight: 700, textTransform: "capitalize" }}
                      />
                    );
                  })}
                </Stack>
              </Box>
            ) : null}

            {/* Collapsible Preview Table */}
            <Collapse in={showPreview}>
              <Box sx={{ mt: 3 }}>
                <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 1 }}>
                  Sample Records Preview (first 50 records):
                </Typography>
                <TableContainer
                  component={Paper}
                  variant="outlined"
                  sx={{ maxHeight: 340, borderRadius: 2 }}
                >
                  <Table size="small" stickyHeader>
                    <TableHead>
                      <TableRow>
                        {previewColumns.map((col) => (
                          <TableCell key={col} sx={{ fontWeight: 700, whiteSpace: "nowrap" }}>
                            {col}
                          </TableCell>
                        ))}
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {previewRows.map((row, idx) => (
                        <TableRow key={idx} hover>
                          {previewColumns.map((col) => (
                            <TableCell key={col} sx={{ fontSize: "0.82rem", whiteSpace: "nowrap" }}>
                              {String(row[col] ?? "")}
                            </TableCell>
                          ))}
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </TableContainer>
              </Box>
            </Collapse>
          </Paper>
        </Grid>
      ) : null}
    </Grid>
  );
};

export default OrderUploadTab;
