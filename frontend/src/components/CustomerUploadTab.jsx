import CheckCircleRoundedIcon from "@mui/icons-material/CheckCircleRounded";
import CloudUploadRoundedIcon from "@mui/icons-material/CloudUploadRounded";
import TableChartRoundedIcon from "@mui/icons-material/TableChartRounded";
import VerifiedRoundedIcon from "@mui/icons-material/VerifiedRounded";
import {
  Box,
  Button,
  Grid,
  Paper,
  Stack,
  Typography,
} from "@mui/material";
import { useState } from "react";
import { Link as RouterLink, useNavigate } from "react-router-dom";
import UploadZone from "./UploadZone";
import { uploadDataset } from "../services/api";

const uploadChecklist = [
  {
    title: "Accepted formats",
    detail: "CSV, TSV, XLS, XLSX, and ZIP inputs are validated and processed.",
    icon: TableChartRoundedIcon,
  },
  {
    title: "Multi-file & folder upload",
    detail: "Upload single files or all 5 datasets as a folder (df_Customers, df_Orders, df_OrderItems, df_Payments, df_Products).",
    icon: VerifiedRoundedIcon,
  },
  {
    title: "Automatic multi-table linking",
    detail: "Relational customer, order, items, and payment streams are joined to compute true Recency, Frequency, and Monetary stats.",
    icon: CloudUploadRoundedIcon,
  },
];

const CustomerUploadTab = () => {
  const navigate = useNavigate();
  const [file, setFile] = useState(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadStatus, setUploadStatus] = useState("");
  const [error, setError] = useState("");
  const [response, setResponse] = useState(null);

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
      (f) => !/\.(csv|tsv|xls|xlsx|zip)$/i.test(f.name)
    );

    if (invalidFile) {
      setError(`File "${invalidFile.name}" is not supported. Please upload CSV, TSV, XLS, XLSX, or ZIP files.`);
      setFile(null);
      return;
    }

    setFile(selected);
    setResponse(null);
    setUploadStatus("");
    setError("");
  };

  const handleUpload = async () => {
    if (!file || (Array.isArray(file) && file.length === 0)) {
      setError("Select a dataset before uploading.");
      return;
    }

    setIsUploading(true);
    setError("");
    setUploadStatus("");

    try {
      const result = await uploadDataset(file);
      setResponse(result);
      setUploadStatus(result.message);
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

  return (
    <Grid container spacing={3}>
      <Grid item xs={12} lg={7}>
        <UploadZone
          file={file}
          isUploading={isUploading}
          uploadStatus={uploadStatus}
          error={error}
          onFileSelect={handleFileSelect}
          onUpload={handleUpload}
          title="Drag and drop your dataset or folder here"
          description="Upload CSV files or all 5 datasets (df_Customers, df_Orders, df_OrderItems, df_Payments, df_Products) as a folder or zip"
          uploadButtonLabel="Upload & Run Analytics"
        />
      </Grid>

      <Grid item xs={12} lg={5}>
        <div className="dh-card" style={{ height: "100%" }}>
          <div className="dh-card__inner" style={{ height: "100%" }}>
            <Typography sx={{ fontSize: 16, fontWeight: 620, letterSpacing: "-0.02em" }}>
              Upload workflow
            </Typography>
            <Typography className="dh-muted" sx={{ fontSize: 13, mt: 0.7, lineHeight: 1.45 }}>
              Upload individual transaction files, all 5 dataset CSVs together, or select the entire folder.
              The backend links customer profiles, order timestamps, payment values, and order items into full RFM metrics.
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

      {response ? (
        <Grid item xs={12}>
          <div className="dh-card">
            <div className="dh-card__inner">
              <Stack
                direction={{ xs: "column", md: "row" }}
                spacing={2}
                alignItems={{ xs: "flex-start", md: "center" }}
                justifyContent="space-between"
              >
                <Stack direction="row" spacing={1.5} alignItems="center">
                  <CheckCircleRoundedIcon sx={{ color: "#149766", fontSize: 32 }} />
                  <Box>
                    <Typography sx={{ fontSize: 15.5, fontWeight: 620 }}>
                      Dataset processed successfully
                    </Typography>
                    <Typography className="dh-muted" sx={{ fontSize: 13, mt: 0.4 }}>
                      {response.uploadMeta?.fileName} - {response.preview?.rows} rows - {response.preview?.columns} columns
                      {response.uploadMeta?.files?.length > 1 ? ` (${response.uploadMeta.files.length} tables linked)` : ""}
                    </Typography>
                  </Box>
                </Stack>

                <Stack direction={{ xs: "column", sm: "row" }} spacing={1}>
                  <RouterLink to="/preview" className="dh-tap dh-tap--primary">
                    Preview Data
                  </RouterLink>
                  <RouterLink to="/dashboard" className="dh-tap dh-tap--secondary">
                    Go To Dashboard
                  </RouterLink>
                  {response.productDatasetId ? (
                    <RouterLink to="/product-analysis" className="dh-tap dh-tap--secondary">
                      Product Analysis
                    </RouterLink>
                  ) : null}
                </Stack>
              </Stack>

              <Typography className="dh-muted" sx={{ display: "block", fontSize: 12, mt: 1.5 }}>
                Uploaded at {new Date(response.uploadMeta?.uploadedAt).toLocaleString("en-IN")}
              </Typography>
            </div>
          </div>
        </Grid>
      ) : null}

      <Grid item xs={12}>
        <div className="dh-card">
          <div
            className="dh-card__inner"
            style={{
              display: "flex",
              flexWrap: "wrap",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 16,
            }}
          >
            <Box>
              <Typography sx={{ fontSize: 15, fontWeight: 620 }}>
                Need to inspect sample records first?
              </Typography>
              <Typography className="dh-muted" sx={{ fontSize: 13, mt: 0.4 }}>
                The preview screen includes pagination, sorting, and missing-value highlighting for
                the uploaded dataset.
              </Typography>
            </Box>
            <button
              type="button"
              className="dh-tap dh-tap--secondary"
              onClick={() => navigate("/preview")}
            >
              Open Preview
            </button>
          </div>
        </div>
      </Grid>
    </Grid>
  );
};

export default CustomerUploadTab;
