import BoltRoundedIcon from "@mui/icons-material/BoltRounded";
import CalendarMonthRoundedIcon from "@mui/icons-material/CalendarMonthRounded";
import CheckCircleRoundedIcon from "@mui/icons-material/CheckCircleRounded";
import CloudUploadRoundedIcon from "@mui/icons-material/CloudUploadRounded";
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
import { quickLoadOrdersDataset, uploadOrderDataset } from "../services/api";
import { formatCurrency, formatNumber } from "../utils/formatters";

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

const OrderUploadTab = () => {
  const theme = useTheme();
  const navigate = useNavigate();

  const [file, setFile] = useState(null);
  const [isUploading, setIsUploading] = useState(false);
  const [isQuickLoading, setIsQuickLoading] = useState(false);
  const [uploadStatus, setUploadStatus] = useState("");
  const [error, setError] = useState("");
  const [response, setResponse] = useState(null);
  const [showPreview, setShowPreview] = useState(false);

  const handleFileSelect = (selected) => {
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

  const handleQuickLoad = async () => {
    setIsQuickLoading(true);
    setError("");
    setUploadStatus("Directly streaming df_Orders.csv from server dataset folder...");

    try {
      const result = await quickLoadOrdersDataset();
      setResponse(result);
      setUploadStatus(result.message || "df_Orders loaded successfully in lightning speed.");
    } catch (quickError) {
      setError(
        quickError?.response?.data?.detail ||
          quickError?.message ||
          "Failed to load df_Orders from dataset folder."
      );
    } finally {
      setIsQuickLoading(false);
    }
  };

  const stats = response?.stats;
  const previewRows = response?.preview?.sample || [];

  return (
    <Grid container spacing={3}>
      {/* 1-Click Fast Ingest Card */}
      <Grid item xs={12}>
        <Paper
          sx={{
            p: 2.5,
            background: alpha(theme.palette.primary.main, 0.05),
            border: "1px solid",
            borderColor: alpha(theme.palette.primary.main, 0.2),
            borderRadius: 3.5,
            display: "flex",
            flexDirection: { xs: "column", md: "row" },
            alignItems: { xs: "flex-start", md: "center" },
            justifyContent: "space-between",
            gap: 2,
          }}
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
              }}
            >
              <BoltRoundedIcon sx={{ fontSize: 28 }} />
            </Box>
            <Box>
              <Typography variant="subtitle1" sx={{ fontWeight: 800 }}>
                ⚡ 1-Click Instant Ingest: df_Orders.csv
              </Typography>
              <Typography variant="body2" color="text.secondary">
                Load your repository dataset directly from <code>dataset/df_Orders.csv</code> (89,316 orders) in under 200ms with zero HTTP upload latency.
              </Typography>
            </Box>
          </Stack>

          <Button
            variant="contained"
            color="primary"
            size="large"
            disabled={isQuickLoading || isUploading}
            startIcon={
              isQuickLoading ? (
                <CircularProgress size={18} color="inherit" />
              ) : (
                <BoltRoundedIcon />
              )
            }
            onClick={handleQuickLoad}
            sx={{
              fontWeight: 700,
              px: 3,
              py: 1.2,
              borderRadius: "12px",
              boxShadow: theme.shadows[3],
              whiteSpace: "nowrap",
            }}
          >
            {isQuickLoading ? "Ingesting at Max Speed..." : "Fast Ingest df_Orders"}
          </Button>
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
        <Paper sx={{ p: 2.8, height: "100%", borderRadius: 3.5 }}>
          <Typography variant="h6">Orders ingestion workflow</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.8 }}>
            Orders dataset connects customer transaction frequencies, recency intervals, order fulfillment statuses, and basket totals into real-time operational views.
          </Typography>

          <Stack spacing={1.7} sx={{ mt: 2.5 }}>
            {uploadChecklist.map((item) => {
              const Icon = item.icon;

              return (
                <Stack
                  key={item.title}
                  direction="row"
                  spacing={1.5}
                  sx={{
                    p: 1.7,
                    borderRadius: 3,
                    border: "1px solid",
                    borderColor: "divider",
                  }}
                >
                  <Icon color="primary" />
                  <Box>
                    <Typography variant="subtitle1" sx={{ fontWeight: 800 }}>
                      {item.title}
                    </Typography>
                    <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                      {item.detail}
                    </Typography>
                  </Box>
                </Stack>
              );
            })}
          </Stack>
        </Paper>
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
                        {stats.columns?.map((col) => (
                          <TableCell key={col} sx={{ fontWeight: 700, whiteSpace: "nowrap" }}>
                            {col}
                          </TableCell>
                        ))}
                      </TableRow>
                    </TableHead>
                    <TableBody>
                      {previewRows.map((row, idx) => (
                        <TableRow key={idx} hover>
                          {stats.columns?.map((col) => (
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
