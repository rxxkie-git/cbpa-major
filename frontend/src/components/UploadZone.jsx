import DriveFolderUploadRoundedIcon from "@mui/icons-material/DriveFolderUploadRounded";
import InsertDriveFileRoundedIcon from "@mui/icons-material/InsertDriveFileRounded";
import { Box, LinearProgress, Stack, Typography } from "@mui/material";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { HugeiconsIcon } from "@hugeicons/react";
import { Cancel01Icon, Folder01Icon, Tick02Icon, Undo02Icon } from "@hugeicons/core-free-icons";
import { useRef, useState } from "react";
import "./AgentGate.css";
import "./DataHubGate.css";

const acceptedFormats = ".csv,.tsv,.xls,.xlsx,.zip";

// Seamless AgentGate-styled drag-and-drop upload card with file and folder support.
const UploadZone = ({
  file,
  isUploading,
  uploadStatus,
  error,
  onFileSelect,
  onUpload,
  onClear,
  endpointLabel = "/upload",
  title = "Drop dataset here",
  description = "Upload CSV, XLS, XLSX, or ZIP files (or all 5 dataset files as a folder).",
  uploadButtonLabel = "Upload Dataset",
}) => {
  const fileInputRef = useRef(null);
  const folderInputRef = useRef(null);
  const [isDragActive, setIsDragActive] = useState(false);
  const reduce = useReducedMotion();
  const spring = reduce ? { duration: 0 } : { type: "spring", duration: 0.32, bounce: 0.12 };
  const fade = { duration: reduce ? 0 : 0.18 };

  const fileList = Array.isArray(file) ? file : file ? [file] : [];
  const hasFiles = fileList.length > 0;
  const hasError = Boolean(error);
  const hasSuccess = Boolean(uploadStatus) && !hasError && !isUploading;
  const settled = hasSuccess || hasError;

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

  const handleReset = () => {
    if (fileInputRef.current) fileInputRef.current.value = "";
    if (folderInputRef.current) folderInputRef.current.value = "";
    if (onClear) {
      onClear();
    } else {
      onFileSelect(null);
    }
  };

  const totalSize = fileList.reduce((acc, f) => acc + (f.size || 0), 0);
  const headerTitle = hasError
    ? "Upload issue"
    : hasSuccess
    ? "Dataset ready"
    : isUploading
    ? "Ingesting dataset…"
    : hasFiles
    ? `${fileList.length === 1 ? fileList[0].name : `${fileList.length} files queued`}`
    : title;

  const headerDesc = hasError
    ? error
    : hasSuccess
    ? uploadStatus
    : isUploading
    ? `Streaming payload to ${endpointLabel}`
    : hasFiles
    ? `Ready to send to ${endpointLabel}`
    : `${description} (${endpointLabel})`;

  return (
    <div className="dh-card">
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

      {/* AgentGate Header */}
      <div className="agent-gate__header">
        <div className="agent-gate__art" aria-hidden="true">
          <motion.svg
            width="50"
            height="50"
            viewBox="0 0 52 52"
            initial={false}
            animate={{ rotate: settled ? 0 : isDragActive || hasFiles ? -5 : -2 }}
            transition={spring}
          >
            <path
              fill="currentColor"
              d="M4 13a5 5 0 015-5h10c4 0 4 5 8 5h16a5 5 0 015 5v21a5 5 0 01-5 5H9a5 5 0 01-5-5Z"
            />
            <path
              fill="#000"
              opacity=".16"
              d="M4 13a5 5 0 015-5h10c4 0 4 5 8 5h16a5 5 0 015 5v21a5 5 0 01-5 5H9a5 5 0 01-5-5Z"
            />
            <motion.g
              initial={false}
              animate={{
                y: settled ? 2 : isDragActive || hasFiles ? -5 : 0,
                rotate: settled ? 0 : isDragActive || hasFiles ? 7 : -3,
              }}
              transition={spring}
            >
              <rect x="8" y="16" width="36" height="24" rx="3" fill="#ffefc9" transform="rotate(-4 26 28)" />
              <rect x="10" y="15" width="33" height="23" rx="3" fill="white" transform="rotate(5 26 27)" />
              <path d="M15 19h12m-12 3h19" stroke="#cbcbd0" strokeLinecap="round" />
            </motion.g>
            <motion.path
              initial={false}
              animate={{ scaleY: settled ? 1.24 : isDragActive || hasFiles ? 0.91 : 1 }}
              transition={spring}
              style={{ originY: 1 }}
              fill="currentColor"
              d="M3 25a4 4 0 014-4h13c4 0 4-3 8-3h17a4 4 0 014 4l-1.6 17a6 6 0 01-6 5H10.6a6 6 0 01-6-5Z"
            />
          </motion.svg>

          <AnimatePresence initial={false}>
            {settled && (
              <motion.span
                className="agent-gate__seal"
                style={{ background: hasError ? "#df554e" : "#149766" }}
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                exit={{ scale: 0 }}
                transition={spring}
              >
                <HugeiconsIcon icon={hasError ? Cancel01Icon : Tick02Icon} size={14} strokeWidth={2.8} />
              </motion.span>
            )}
          </AnimatePresence>
        </div>

        <div className="agent-gate__copy" role="status" aria-atomic="true">
          <motion.div
            key={hasError ? "err" : hasSuccess ? "ok" : hasFiles ? "queued" : "idle"}
            initial={reduce ? false : { opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            transition={fade}
          >
            <div className="agent-gate__title">{headerTitle}</div>
            <div className="agent-gate__description">{headerDesc}</div>
          </motion.div>
        </div>

        {(hasFiles || settled) && !isUploading && (
          <motion.button
            type="button"
            className="agent-gate__tap agent-gate__undo"
            aria-label="Reset selection"
            title="Reset selection"
            onClick={handleReset}
            initial={{ opacity: 0, rotate: reduce ? 0 : 40 }}
            animate={{ opacity: 1, rotate: 0 }}
            transition={spring}
          >
            <HugeiconsIcon icon={Undo02Icon} size={18} strokeWidth={1.9} aria-hidden="true" />
          </motion.button>
        )}
      </div>

      {/* Recessed Dropzone */}
      <div
        className={`dh-dropzone ${isDragActive ? "dh-dropzone--active" : ""}`}
        onDragOver={(event) => {
          event.preventDefault();
          setIsDragActive(true);
        }}
        onDragLeave={() => setIsDragActive(false)}
        onDrop={handleDrop}
        onClick={() => fileInputRef.current?.click()}
      >
        <Typography sx={{ fontSize: 14, fontWeight: 600 }}>
          {isDragActive ? "Release to stage dataset" : "Drag & drop files or folder here"}
        </Typography>
        <Typography className="dh-muted" sx={{ fontSize: 12.5, mt: 0.5 }}>
          CSV, TSV, XLS, XLSX, ZIP — or a full 5-table dataset folder
        </Typography>

        <Stack
          direction={{ xs: "column", sm: "row" }}
          spacing={1}
          justifyContent="center"
          sx={{ mt: 2 }}
          onClick={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            className="dh-tap dh-tap--secondary"
            onClick={() => fileInputRef.current?.click()}
            disabled={isUploading}
          >
            <HugeiconsIcon icon={Folder01Icon} size={16} strokeWidth={1.9} aria-hidden="true" />
            Browse Files
          </button>
          <button
            type="button"
            className="dh-tap dh-tap--secondary"
            onClick={() => folderInputRef.current?.click()}
            disabled={isUploading}
          >
            <DriveFolderUploadRoundedIcon sx={{ fontSize: 17 }} />
            Upload Folder
          </button>
        </Stack>
      </div>

      {/* Queued File(s) & Seamless Action Bar */}
      <AnimatePresence initial={false}>
        {hasFiles && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ ...spring, opacity: fade }}
            style={{ overflow: "hidden" }}
          >
            <Box sx={{ pt: "6px" }}>
              <div className="dh-file-row">
                <InsertDriveFileRoundedIcon sx={{ color: "var(--ag-folder)", fontSize: 22 }} />
                <Box sx={{ flex: 1, minWidth: 0 }}>
                  {fileList.length === 1 ? (
                    <>
                      <Typography noWrap sx={{ fontSize: 13.5, fontWeight: 600 }}>
                        {fileList[0].name}
                      </Typography>
                      <Typography className="dh-muted" sx={{ fontSize: 12 }}>
                        {(fileList[0].size / 1024).toFixed(1)} KB
                      </Typography>
                    </>
                  ) : (
                    <>
                      <Typography noWrap sx={{ fontSize: 13.5, fontWeight: 600 }}>
                        {fileList.length} files selected ({fileList.map((f) => f.name).join(", ")})
                      </Typography>
                      <Typography className="dh-muted" sx={{ fontSize: 12 }}>
                        Total: {(totalSize / (1024 * 1024)).toFixed(2)} MB
                      </Typography>
                    </>
                  )}
                </Box>
              </div>

              {isUploading && (
                <Box sx={{ px: 0.5, pt: 1 }}>
                  <LinearProgress
                    sx={{
                      height: 5,
                      borderRadius: 99,
                      backgroundColor: "var(--ag-recessed)",
                      "& .MuiLinearProgress-bar": {
                        backgroundColor: "var(--ag-ink)",
                        borderRadius: 99,
                      },
                    }}
                  />
                </Box>
              )}

              <Box
                sx={{
                  display: "grid",
                  gridTemplateColumns: "1fr 1.6fr",
                  gap: "6px",
                  pt: "6px",
                }}
              >
                <button
                  type="button"
                  className="dh-tap dh-tap--secondary"
                  onClick={handleReset}
                  disabled={isUploading}
                >
                  Clear
                </button>
                <button
                  type="button"
                  className="dh-tap dh-tap--primary"
                  onClick={onUpload}
                  disabled={isUploading}
                >
                  {isUploading ? "Uploading & Analyzing…" : uploadButtonLabel}
                </button>
              </Box>
            </Box>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default UploadZone;
