import DriveFolderUploadRoundedIcon from "@mui/icons-material/DriveFolderUploadRounded";
import InsertDriveFileRoundedIcon from "@mui/icons-material/InsertDriveFileRounded";
import PublishRoundedIcon from "@mui/icons-material/PublishRounded";
import { alpha, Box, Button, LinearProgress, Paper, Stack, Typography, useTheme } from "@mui/material";
import { useRef, useState } from "react";

const acceptedFormats = ".csv,.tsv,.xls,.xlsx,.zip";

// Drag-and-drop upload area with click-to-browse files and folder support.
const UploadZone = ({
  file,
  isUploading,
  uploadStatus,
  error,
  onFileSelect,
  onUpload,
  endpointLabel = "/upload",
  title = "Drag and drop your dataset here",
  description = "Upload CSV, XLS, XLSX, or ZIP files (or all 5 dataset files as a folder).",
  uploadButtonLabel = "Upload Dataset",
}) => {
  const theme = useTheme();
  const fileInputRef = useRef(null);
  const folderInputRef = useRef(null);
  const [isDragActive, setIsDragActive] = useState(false);

  const fileList = Array.isArray(file) ? file : file ? [file] : [];

  const handleFiles = (incomingList) => {
    if (!incomingList || incomingList.length === 0) return;
    const files = Array.from(incomingList);
    onFileSelect(files.length === 1 ? files[0] : files);
  };

  const handleDrop = (event) => {
    event.preventDefault();
    setIsDragActive(false);
    handleFiles(event.dataTransfer.files);
  };

  const totalSize = fileList.reduce((acc, f) => acc + (f.size || 0), 0);

  return (
    <Paper sx={{ p: { xs: 2.5, md: 3.5 } }}>
      <input
        ref={fileInputRef}
        type="file"
        hidden
        multiple
        accept={acceptedFormats}
        onChange={(event) => handleFiles(event.target.files)}
      />

      <input
        ref={folderInputRef}
        type="file"
        hidden
        webkitdirectory=""
        directory=""
        onChange={(event) => handleFiles(event.target.files)}
      />

      <Box
        onDragOver={(event) => {
          event.preventDefault();
          setIsDragActive(true);
        }}
        onDragLeave={() => setIsDragActive(false)}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current?.click()}
        sx={{
          cursor: "pointer",
          borderRadius: 5,
          border: "2px dashed",
          borderColor: isDragActive ? "primary.main" : "divider",
          p: { xs: 3, md: 5 },
          textAlign: "center",
          transition: "all 180ms ease",
          backgroundColor: alpha(theme.palette.primary.main, isDragActive ? 0.12 : 0.05),
          "&:hover": {
            borderColor: "primary.main",
            backgroundColor: alpha(theme.palette.primary.main, 0.09),
          },
        }}
      >
        <Box
          sx={{
            width: 72,
            height: 72,
            mx: "auto",
            borderRadius: "24px",
            display: "grid",
            placeItems: "center",
            color: "primary.main",
            backgroundColor: alpha(theme.palette.primary.main, 0.16),
          }}
        >
          <PublishRoundedIcon sx={{ fontSize: 34 }} />
        </Box>

        <Typography variant="h5" sx={{ mt: 2.2 }}>
          {title}
        </Typography>
        <Typography variant="body1" color="text.secondary" sx={{ mt: 1 }}>
          {description} <strong>{endpointLabel}</strong>.
        </Typography>

        <Stack
          direction={{ xs: "column", sm: "row" }}
          spacing={1.5}
          justifyContent="center"
          sx={{ mt: 2.5 }}
          onClick={(e) => e.stopPropagation()}
        >
          <Button
            variant="outlined"
            onClick={() => fileInputRef.current?.click()}
          >
            Browse Files
          </Button>
          <Button
            variant="outlined"
            startIcon={<DriveFolderUploadRoundedIcon />}
            onClick={() => folderInputRef.current?.click()}
          >
            Upload Folder
          </Button>
        </Stack>
      </Box>

      <Stack spacing={1.5} sx={{ mt: 2.5 }}>
        <Typography variant="body2" color="text.secondary">
          Supported: CSV, XLS, XLSX, ZIP, or complete dataset folder (df_Customers, df_Orders, df_OrderItems, df_Payments, df_Products)
        </Typography>

        {fileList.length > 0 ? (
          <Stack
            direction={{ xs: "column", sm: "row" }}
            spacing={1.5}
            alignItems={{ xs: "flex-start", sm: "center" }}
            sx={{
              p: 1.75,
              borderRadius: 3,
              backgroundColor: alpha(theme.palette.primary.main, 0.08),
            }}
          >
            <InsertDriveFileRoundedIcon color="primary" />
            <Box sx={{ flexGrow: 1 }}>
              {fileList.length === 1 ? (
                <>
                  <Typography variant="subtitle2">{fileList[0].name}</Typography>
                  <Typography variant="caption" color="text.secondary">
                    {(fileList[0].size / 1024).toFixed(1)} KB
                  </Typography>
                </>
              ) : (
                <>
                  <Typography variant="subtitle2">
                    {fileList.length} files selected ({fileList.map((f) => f.name).join(", ")})
                  </Typography>
                  <Typography variant="caption" color="text.secondary">
                    Total: {(totalSize / (1024 * 1024)).toFixed(2)} MB
                  </Typography>
                </>
              )}
            </Box>

            <Button variant="contained" onClick={onUpload} disabled={isUploading}>
              {isUploading ? "Uploading & Analyzing..." : uploadButtonLabel}
            </Button>
          </Stack>
        ) : null}

        {isUploading ? <LinearProgress /> : null}

        {uploadStatus ? (
          <Typography variant="body2" color="success.main">
            {uploadStatus}
          </Typography>
        ) : null}

        {error ? (
          <Typography variant="body2" color="error.main">
            {error}
          </Typography>
        ) : null}
      </Stack>
    </Paper>
  );
};

export default UploadZone;
