import CheckCircleRoundedIcon from "@mui/icons-material/CheckCircleRounded";
import CategoryRoundedIcon from "@mui/icons-material/CategoryRounded";
import CloudUploadRoundedIcon from "@mui/icons-material/CloudUploadRounded";
import Inventory2RoundedIcon from "@mui/icons-material/Inventory2Rounded";
import VerifiedRoundedIcon from "@mui/icons-material/VerifiedRounded";
import { Box, Grid, Paper, Stack, Typography } from "@mui/material";
import { useState } from "react";
import { useNavigate } from "react-router-dom";
import UploadZone from "./UploadZone";
import { uploadProductDataset } from "../services/api";

const uploadChecklist = [
  {
    title: "Accepted formats",
    detail: "CSV, XLS, and XLSX inputs are validated before being posted to the backend.",
    icon: Inventory2RoundedIcon,
  },
  {
    title: "Separate product context",
    detail: "Product uploads are saved independently so they do not interfere with customer analytics datasets.",
    icon: VerifiedRoundedIcon,
  },
  {
    title: "Structured intake",
    detail: "Rows and columns are prepared for a future storage layer without coupling this step to a specific database backend.",
    icon: CloudUploadRoundedIcon,
  },
];

const ProductUploadTab = () => {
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
      setError(`File "${invalidFile.name}" is not supported. Please upload CSV, XLS, XLSX, or ZIP files.`);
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
      setError("Select a product dataset before uploading.");
      return;
    }

    setIsUploading(true);
    setError("");
    setUploadStatus("");

    try {
      const result = await uploadProductDataset(file);
      setResponse(result);
      setUploadStatus(result.message);
    } catch (uploadError) {
      setError(uploadError?.response?.data?.detail || uploadError?.message || "Upload failed. Please try again.");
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
          endpointLabel="/upload-product"
          title="Drag and drop your product dataset here"
          description="Upload CSV, XLS, or XLSX files and send them to the backend endpoint"
          uploadButtonLabel="Upload Product Dataset"
        />
      </Grid>

      <Grid item xs={12} lg={5}>
        <div className="dh-card" style={{ height: "100%" }}>
          <div className="dh-card__inner" style={{ height: "100%" }}>
            <Typography sx={{ fontSize: 16, fontWeight: 620, letterSpacing: "-0.02em" }}>
              Product upload workflow
            </Typography>
            <Typography className="dh-muted" sx={{ fontSize: 13, mt: 0.7, lineHeight: 1.45 }}>
              This section stores product data for future processing. It follows the same upload experience as customer data but keeps a separate product dataset reference.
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
                      Product dataset uploaded successfully
                    </Typography>
                    <Typography className="dh-muted" sx={{ fontSize: 13, mt: 0.4 }}>
                      {response.uploadMeta?.fileName} - {response.preview?.rows} rows - {response.preview?.columns} columns
                    </Typography>
                    <Stack direction="row" spacing={0.8} alignItems="center" sx={{ mt: 0.8 }}>
                      <CategoryRoundedIcon sx={{ color: "var(--ag-folder)", fontSize: 16 }} />
                      <Typography className="dh-muted" sx={{ fontSize: 12 }}>
                        Product dataset ID: {response.datasetId}
                      </Typography>
                    </Stack>
                  </Box>
                </Stack>

                <button
                  type="button"
                  className="dh-tap dh-tap--primary"
                  onClick={() => navigate("/product-analysis")}
                >
                  Open Product Analysis
                </button>
              </Stack>
            </div>
          </div>
        </Grid>
      ) : null}
    </Grid>
  );
};

export default ProductUploadTab;
