import { useEffect, useState } from "react";
import axios from "axios";
import {
  Dialog,
  Box,
  Typography,
  IconButton,
  Button,
  CircularProgress,
} from "@mui/material";
import CloseIcon from "@mui/icons-material/Close";
import OpenInNewIcon from "@mui/icons-material/OpenInNew";
import DownloadOutlinedIcon from "@mui/icons-material/DownloadOutlined";
import PictureAsPdfOutlinedIcon from "@mui/icons-material/PictureAsPdfOutlined";

interface PdfTarget {
  url: string;
  fileName: string;
}

type Listener = (target: PdfTarget) => void;
const listeners = new Set<Listener>();

export function isPdfFile(fileType?: string, fileName?: string, url?: string): boolean {
  if (fileType && fileType.toLowerCase().includes("pdf")) return true;
  if (fileName && /\.pdf(\?|$)/i.test(fileName)) return true;
  if (url && /\.pdf(\?|$)/i.test(url)) return true;
  return false;
}

export function openPdfViewer(url: string, fileName = "document.pdf") {
  listeners.forEach((l) => l({ url, fileName }));
}

export function PdfPreviewHost() {
  const [target, setTarget] = useState<PdfTarget | null>(null);
  const [blobUrl, setBlobUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const handler: Listener = (next) => setTarget(next);
    listeners.add(handler);
    return () => {
      listeners.delete(handler);
    };
  }, []);

  useEffect(() => {
    if (!target) {
      setBlobUrl(null);
      setFailed(false);
      return;
    }

    let cancelled = false;
    let createdUrl: string | null = null;

    setLoading(true);
    setFailed(false);
    setBlobUrl(null);

    axios
      .get<Blob>(target.url, { responseType: "blob", timeout: 30000 })
      .then((res) => {
        if (cancelled) return;
        const pdfBlob = new Blob([res.data], { type: "application/pdf" });
        createdUrl = URL.createObjectURL(pdfBlob);
        setBlobUrl(createdUrl);
      })
      .catch(() => {
        if (!cancelled) setFailed(true);
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
      if (createdUrl) URL.revokeObjectURL(createdUrl);
    };
  }, [target]);

  const handleClose = () => {
    setTarget(null);
  };

  return (
    <Dialog
      open={Boolean(target)}
      onClose={handleClose}
      fullWidth
      maxWidth="lg"
      slotProps={{
        paper: {
          sx: {
            height: { xs: "92dvh", sm: "88vh" },
            maxHeight: "92dvh",
            borderRadius: "12px",
            overflow: "hidden",
            display: "flex",
            flexDirection: "column",
            bgcolor: "background.paper",
          },
        },
      }}
    >
      {/* Header */}
      <Box
        sx={{
          px: 2.5,
          py: 1.5,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 1.5,
          borderBottom: "1px solid",
          borderColor: "divider",
          bgcolor: "background.paper",
          flexShrink: 0,
        }}
      >
        <Box sx={{ display: "flex", alignItems: "center", gap: 1.25, minWidth: 0 }}>
          <PictureAsPdfOutlinedIcon sx={{ color: "#DC2626", fontSize: 22, flexShrink: 0 }} />
          <Typography
            variant="subtitle2"
            sx={{ fontWeight: 700, fontSize: "14px" }}
            noWrap
            title={target?.fileName}
          >
            {target?.fileName || "Document.pdf"}
          </Typography>
        </Box>

        <Box sx={{ display: "flex", alignItems: "center", gap: 1, flexShrink: 0 }}>
          {target && (
            <>
              <Button
                size="small"
                variant="outlined"
                startIcon={<OpenInNewIcon sx={{ fontSize: 15 }} />}
                onClick={() => window.open(blobUrl || target.url, "_blank", "noopener,noreferrer")}
                sx={{
                  textTransform: "none",
                  fontWeight: 600,
                  fontSize: "12px",
                  borderRadius: "7px",
                  display: { xs: "none", sm: "inline-flex" },
                }}
              >
                Open Tab
              </Button>
              <Button
                size="small"
                variant="contained"
                component="a"
                href={blobUrl || target.url}
                download={target.fileName}
                target="_blank"
                rel="noopener noreferrer"
                startIcon={<DownloadOutlinedIcon sx={{ fontSize: 15 }} />}
                sx={{
                  textTransform: "none",
                  fontWeight: 600,
                  fontSize: "12px",
                  borderRadius: "7px",
                  boxShadow: "none",
                }}
              >
                Download
              </Button>
            </>
          )}
          <IconButton size="small" onClick={handleClose} aria-label="Close PDF viewer">
            <CloseIcon sx={{ fontSize: 19 }} />
          </IconButton>
        </Box>
      </Box>

      {/* Body */}
      <Box
        sx={{
          flex: 1,
          minHeight: 0,
          bgcolor: "#F8FAFC",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        {loading && (
          <Box sx={{ textAlign: "center", p: 4 }}>
            <CircularProgress size={32} />
            <Typography variant="body2" color="text.secondary" sx={{ mt: 1.5, fontWeight: 600 }}>
              Loading PDF…
            </Typography>
          </Box>
        )}

        {!loading && blobUrl && (
          <iframe
            src={blobUrl}
            title={target?.fileName || "PDF Viewer"}
            style={{ width: "100%", height: "100%", border: "none", display: "block" }}
          />
        )}

        {!loading && failed && target && (
          <Box sx={{ textAlign: "center", p: 4, maxWidth: 420 }}>
            <PictureAsPdfOutlinedIcon sx={{ fontSize: 44, color: "#DC2626", mb: 1.5 }} />
            <Typography variant="subtitle1" sx={{ fontWeight: 800, mb: 0.75, color: "#0F172A" }}>
              Unable to preview this PDF
            </Typography>
            <Typography variant="body2" sx={{ color: "#475569", mb: 2.5, lineHeight: 1.6 }}>
              The file host denied inline access for this document. Try opening it directly or re-uploading the PDF.
            </Typography>
            <Button
              variant="contained"
              onClick={() => window.open(target.url, "_blank", "noopener,noreferrer")}
              endIcon={<OpenInNewIcon sx={{ fontSize: 16 }} />}
              sx={{ textTransform: "none", fontWeight: 700, borderRadius: "8px", boxShadow: "none" }}
            >
              Open Directly
            </Button>
          </Box>
        )}
      </Box>
    </Dialog>
  );
}

