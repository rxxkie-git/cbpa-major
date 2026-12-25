import SearchRoundedIcon from "@mui/icons-material/SearchRounded";
import HubRoundedIcon from "@mui/icons-material/HubRounded";
import {
  alpha,
  Avatar,
  Box,
  Button,
  Chip,
  FormControl,
  Grid,
  InputAdornment,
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
import { useDeferredValue, useState, useCallback, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import DataTable from "../components/DataTable";
import ErrorState from "../components/ErrorState";
import LoadingState from "../components/LoadingState";
import NoDatasetState from "../components/NoDatasetState";
import PageHeader from "../components/PageHeader";
import TiltedCard from "../components/TiltedCard";
import useApiData from "../hooks/useApiData";
import { getClusteringOutput } from "../services/api";
import { getDatasetId } from "../utils/storage";
import { formatCurrency, getInitials, getSegmentColor } from "../utils/formatters";

const emptySegments = {
  segments: [],
  customers: [],
  modelMeta: {
    selectedAlgorithm: "unknown",
    bestSilhouetteScore: 0,
  },
};

// Segments page turns clustering output into a filterable customer roster.
const Segments = () => {
  const navigate = useNavigate();
  const theme = useTheme();
  const hasDataset = Boolean(getDatasetId());
  const [clusterBy, setClusterBy] = useState("default");
  const [clusterCount, setClusterCount] = useState(0);
  const [draftClusterCount, setDraftClusterCount] = useState("4");
  const { data, loading, error, reload } = useApiData(
    useCallback(() => getClusteringOutput({ clusterBy, clusterCount }), [clusterBy, clusterCount]),
    emptySegments,
    [clusterBy, clusterCount],
    hasDataset
  );
  const [selectedSegment, setSelectedSegment] = useState("All");
  const [searchValue, setSearchValue] = useState("");
  const deferredSearch = useDeferredValue(searchValue);

  useEffect(() => {
    setSelectedSegment("All");
  }, [clusterBy, clusterCount]);

  const applyClusterCount = () => {
    const parsed = Number(draftClusterCount);
    const clamped = Number.isFinite(parsed) ? Math.min(12, Math.max(2, Math.round(parsed))) : 4;
    setDraftClusterCount(String(clamped));
    setClusterCount(clamped);
  };

  const customers = Array.isArray(data?.customers) ? data.customers : [];
  const hasCustomerData = customers.length > 0;
  const showInitialLoading = loading && !hasCustomerData;
  const showBlockingError = Boolean(error) && !hasCustomerData;

  if (!hasDataset) {
    return (
      <NoDatasetState 
        message="Please upload a customer dataset to explore segmentation profiles."
        buttonText="Upload Dataset"
        uploadPath="/upload"
      />
    );
  }

  if (showInitialLoading) {
    return (
      <LoadingState
        title="Loading customer segments..."
        description="Preparing cohort summaries and customer-level tables."
      />
    );
  }

  if (showBlockingError) {
    return <ErrorState message={error} onRetry={reload} />;
  }

  if (!hasCustomerData) {
    return (
      <Box>
        <PageHeader
          eyebrow="Cohort Explorer"
          title="No customer segments available"
          subtitle="Upload a customer dataset first to generate segmentation results."
          chipLabel="Awaiting data"
          actionLabel="Upload Data"
          onActionClick={() => navigate("/upload")}
        />
        <Paper sx={{ p: 4, mt: 3 }}>
          <Typography variant="h6">No segment data found</Typography>
          <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
            The customer segments page requires an uploaded dataset and completed clustering analysis. Upload fresh data or retry the upload if the results page is empty.
          </Typography>
        </Paper>
      </Box>
    );
  }

  const clusterStats = Object.values(
    customers.reduce((acc, customer) => {
      const clusterKey = customer.cluster || "Unassigned";

      if (!acc[clusterKey]) {
        acc[clusterKey] = {
          cluster: clusterKey,
          customers: 0,
          highRisk: 0,
          totalMonetary: 0,
        };
      }

      acc[clusterKey].customers += 1;
      acc[clusterKey].totalMonetary += Number(customer.monetary || 0);
      if (customer.churnRisk === "High") {
        acc[clusterKey].highRisk += 1;
      }

      return acc;
    }, {})
  )
    .sort((left, right) => right.customers - left.customers)
    .slice(0, 8);

  const segments = Array.isArray(data?.segments) && data.segments.length > 0
    ? data.segments.map(s => ({
        segment: s.segment || s.name,
        value: s.value?.toLocaleString() || s.value
      }))
    : clusterStats.map(stat => ({
        segment: stat.cluster,
        value: stat.customers.toLocaleString()
      }));

  const totalReportedCustomers = data?.totalCustomers || (
    Array.isArray(data?.segments) && data.segments.length > 0
      ? data.segments.reduce((acc, curr) => acc + (Number(curr.value) || 0), 0)
      : customers.length
  );

  const filteredRows = customers.filter((customer) => {
    const matchesSegment =
      selectedSegment === "All" ||
      customer.segment === selectedSegment ||
      customer.cluster === selectedSegment;
    const haystack = `${customer.id} ${customer.customerName} ${customer.city}`.toLowerCase();
    const matchesSearch = haystack.includes(deferredSearch.trim().toLowerCase());

    return matchesSegment && matchesSearch;
  });

  const maxClusterCount = Math.max(...clusterStats.map((item) => item.customers), 1);

  const clusterColor = (clusterName) => {
    const index = Math.max(Number(String(clusterName).replace(/[^0-9]/g, "")) - 1, 0);
    const colors = [
      theme.palette.primary.main,
      theme.palette.secondary.main,
      theme.palette.success.main,
      theme.palette.warning.main,
    ];
    return colors[index % colors.length];
  };

  const columns = [
    {
      id: "customerName",
      label: "Customer",
      minWidth: 220,
      render: (value, row) => (
        <Stack direction="row" spacing={1.25} alignItems="center">
          <Avatar sx={{ bgcolor: alpha(theme.palette.secondary.main, 0.16), color: "secondary.main" }}>
            {getInitials(value)}
          </Avatar>
          <Box>
            <Typography variant="subtitle2">{value}</Typography>
            <Typography variant="caption" color="text.secondary">
              {row.id} - {row.city}
            </Typography>
          </Box>
        </Stack>
      ),
    },
    {
      id: "segment",
      label: "Segment",
      render: (value) => (
        <Chip
          label={value}
          size="small"
          sx={{
            color: getSegmentColor(value),
            backgroundColor: alpha(getSegmentColor(value), 0.12),
          }}
        />
      ),
    },
    { id: "cluster", label: "Cluster" },
    { id: "recency", label: "Recency (days)" },
    { id: "frequency", label: "Frequency" },
    {
      id: "monetary",
      label: "Monetary",
      render: (value) => formatCurrency(value),
    },
    {
      id: "churnRisk",
      label: "Risk",
      render: (value) => (
        <Chip
          label={value}
          size="small"
          color={value === "High" ? "warning" : value === "Medium" ? "secondary" : "success"}
          variant="outlined"
        />
      ),
    },
  ];

  return (
    <Box>
      <PageHeader
        eyebrow="Cohort Explorer"
        title="Explore customer segments with filters and drill-down"
        subtitle="Compare high-value, loyal, at-risk, and low-value customers with searchable, color-coded segmentation tables."
        chipLabel={totalReportedCustomers > filteredRows.length 
          ? `${filteredRows.length.toLocaleString()} displayed (${totalReportedCustomers.toLocaleString()} total)`
          : `${filteredRows.length.toLocaleString()} customers visible`}
        actionLabel="See Insights"
        onActionClick={() => navigate("/insights")}
      />

      {loading ? <LinearProgress sx={{ mb: 2, borderRadius: 999 }} /> : null}
      {error ? (
        <Paper sx={{ p: 1.5, mb: 2 }}>
          <Typography variant="body2" color="warning.main">
            {`Unable to refresh segments right now: ${error}`}
          </Typography>
        </Paper>
      ) : null}

      <Grid container spacing={3}>
        <Grid item xs={12}>
          <Paper
            sx={{
              p: 2.3,
              background:
                "linear-gradient(135deg, rgba(15,118,110,0.12), rgba(37,99,235,0.10), rgba(249,115,22,0.08))",
            }}
          >
            <Typography variant="subtitle2" color="text.secondary">
              Trained Model Summary
            </Typography>
            <Typography variant="body1" sx={{ mt: 0.6, fontWeight: 700 }}>
              {`Selected algorithm: ${String(data.modelMeta?.selectedAlgorithm || "unknown").toUpperCase()}`}
            </Typography>
            <Typography variant="body2" color="text.secondary" sx={{ mt: 0.4 }}>
              {`Best silhouette score: ${Number(data.modelMeta?.bestSilhouetteScore || 0).toFixed(2)}`}
            </Typography>

            <Stack direction={{ xs: "column", md: "row" }} spacing={1.5} sx={{ mt: 1.75 }} alignItems={{ xs: "stretch", md: "center" }}>
              <FormControl size="small" sx={{ minWidth: 250 }}>
                <InputLabel id="customer-cluster-by-label">Cluster By</InputLabel>
                <Select
                  labelId="customer-cluster-by-label"
                  label="Cluster By"
                  value={clusterBy}
                  onChange={(event) => {
                    const nextBy = event.target.value;
                    setClusterBy(nextBy);
                    if (nextBy !== "default" && clusterCount === 0) {
                      const parsed = Number(draftClusterCount);
                      setClusterCount(Number.isFinite(parsed) && parsed >= 2 ? parsed : 4);
                    }
                  }}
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
                value={draftClusterCount}
                onChange={(event) => setDraftClusterCount(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    applyClusterCount();
                  }
                }}
                inputProps={{ min: 2, max: 12 }}
                sx={{ width: { xs: "100%", md: 140 } }}
              />

              <Button
                variant="contained"
                size="small"
                onClick={applyClusterCount}
                disabled={loading}
                sx={{ height: 40, px: 2.2, borderRadius: "12px" }}
              >
                Apply
              </Button>

              <Chip label={`Cluster by: ${clusterBy}`} variant="outlined" />
              <Chip label={`Cluster count: ${clusterCount === 0 ? "Auto" : clusterCount}`} variant="outlined" />
            </Stack>
          </Paper>
        </Grid>

        {clusterStats.length > 0 ? (
          <Grid item xs={12}>
            <Paper sx={{ p: 2.5, borderRadius: "22px" }}>
              <Stack
                direction={{ xs: "column", sm: "row" }}
                spacing={1.2}
                alignItems={{ xs: "flex-start", sm: "center" }}
                justifyContent="space-between"
                sx={{ mb: 2.2 }}
              >
                <Stack direction="row" spacing={1.2} alignItems="center">
                  <HubRoundedIcon color="primary" />
                  <Box>
                    <Typography variant="h6">Cluster Snapshot</Typography>
                    <Typography variant="body2" color="text.secondary">
                      Click any cluster card to filter the customer table below.
                    </Typography>
                  </Box>
                </Stack>
                {selectedSegment !== "All" ? (
                  <Chip
                    clickable
                    size="small"
                    label={`Filtering: ${selectedSegment} ×`}
                    onClick={() => setSelectedSegment("All")}
                    color="primary"
                    sx={{ fontWeight: 600, borderRadius: "10px" }}
                  />
                ) : null}
              </Stack>

              <Grid container spacing={2}>
                {clusterStats.map((item) => {
                  const tone = clusterColor(item.cluster);
                  const ratio = (item.customers / maxClusterCount) * 100;
                  const isSelected = selectedSegment === item.cluster;
                  const isDark = theme.palette.mode === "dark";

                  return (
                    <Grid item xs={12} sm={6} lg={3} key={item.cluster}>
                      <TiltedCard
                        containerWidth="100%"
                        containerHeight="auto"
                        rotateAmplitude={6}
                        scaleOnHover={1.02}
                        glare={0.28}
                        shadow={0.35}
                        borderRadius="20px"
                        showTooltip={false}
                        onClick={() =>
                          setSelectedSegment((prev) =>
                            prev === item.cluster ? "All" : item.cluster
                          )
                        }
                      >
                        <Paper
                          elevation={0}
                          sx={{
                            p: 2.2,
                            height: "100%",
                            borderRadius: "20px",
                            border: "1px solid",
                            borderColor: isSelected
                              ? tone
                              : isDark
                                ? "rgba(255, 255, 255, 0.1)"
                                : "rgba(0, 0, 0, 0.08)",
                            backgroundColor: isDark ? "#1c1c20" : "#ffffff",
                            boxShadow: isSelected
                              ? `0 0 0 1px ${tone}, 0 16px 34px -12px ${alpha(tone, 0.35)}`
                              : "none",
                            transition: "border-color 160ms ease, box-shadow 160ms ease",
                          }}
                        >
                          <Stack direction="row" justifyContent="space-between" alignItems="center" spacing={1}>
                            <Stack direction="row" spacing={1} alignItems="center">
                              <Box
                                sx={{
                                  width: 10,
                                  height: 10,
                                  borderRadius: "50%",
                                  backgroundColor: tone,
                                  flexShrink: 0,
                                }}
                              />
                              <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
                                {item.cluster}
                              </Typography>
                            </Stack>
                            <Chip
                              label={`${item.customers.toLocaleString()}`}
                              size="small"
                              sx={{
                                height: 22,
                                fontSize: 11.5,
                                bgcolor: alpha(tone, 0.14),
                                color: tone,
                                fontWeight: 700,
                                borderRadius: "8px",
                              }}
                            />
                          </Stack>

                          <Typography variant="h4" sx={{ mt: 1.5, fontWeight: 700, letterSpacing: "-0.02em" }}>
                            {item.customers.toLocaleString()}
                          </Typography>
                          <Typography variant="caption" color="text.secondary">
                            Customers assigned to this cluster
                          </Typography>

                          <Box
                            sx={{
                              mt: 1.5,
                              height: 6,
                              borderRadius: 999,
                              backgroundColor: alpha(tone, 0.16),
                              overflow: "hidden",
                            }}
                          >
                            <Box
                              sx={{
                                width: `${ratio}%`,
                                height: "100%",
                                borderRadius: 999,
                                background: `linear-gradient(90deg, ${tone}, ${alpha(tone, 0.65)})`,
                              }}
                            />
                          </Box>

                          <Stack
                            direction="row"
                            justifyContent="space-between"
                            sx={{
                              mt: 1.6,
                              pt: 1.3,
                              borderTop: `1px solid ${theme.palette.divider}`,
                            }}
                          >
                            <Box>
                              <Typography variant="caption" color="text.secondary">
                                High Risk
                              </Typography>
                              <Typography variant="body2" sx={{ fontWeight: 700 }}>
                                {item.highRisk.toLocaleString()}
                              </Typography>
                            </Box>
                            <Box sx={{ textAlign: "right" }}>
                              <Typography variant="caption" color="text.secondary">
                                Monetary
                              </Typography>
                              <Typography variant="body2" sx={{ fontWeight: 700 }}>
                                {formatCurrency(item.totalMonetary)}
                              </Typography>
                            </Box>
                          </Stack>
                        </Paper>
                      </TiltedCard>
                    </Grid>
                  );
                })}
              </Grid>
            </Paper>
          </Grid>
        ) : null}

        <Grid item xs={12}>
          <Paper sx={{ p: 2.3, mb: 0 }}>
            <Stack
              direction={{ xs: "column", md: "row" }}
              spacing={1.5}
              justifyContent="space-between"
              alignItems={{ xs: "stretch", md: "center" }}
            >
              <Stack direction={{ xs: "column", md: "row" }} spacing={1.5} sx={{ flexGrow: 1 }}>
                <TextField
                  value={searchValue}
                  onChange={(event) => setSearchValue(event.target.value)}
                  placeholder="Search by customer name, ID, or city"
                  fullWidth
                  InputProps={{
                    startAdornment: (
                      <InputAdornment position="start">
                        <SearchRoundedIcon />
                      </InputAdornment>
                    ),
                  }}
                />
                <TextField
                  select
                  label="Segment"
                  value={selectedSegment}
                  onChange={(event) => setSelectedSegment(event.target.value)}
                  sx={{ minWidth: { xs: "100%", md: 240 } }}
                >
                  <MenuItem value="All">All Segments</MenuItem>
                  {segments.map((segment) => (
                    <MenuItem key={segment.segment} value={segment.segment}>
                      {segment.segment}
                    </MenuItem>
                  ))}
                </TextField>
              </Stack>

              <Typography variant="body2" color="text.secondary">
                Filtered result count: {filteredRows.length}
              </Typography>
            </Stack>
          </Paper>
          <DataTable columns={columns} rows={filteredRows} defaultOrderBy="monetary" />
        </Grid>
      </Grid>
    </Box>
  );
};

export default Segments;

