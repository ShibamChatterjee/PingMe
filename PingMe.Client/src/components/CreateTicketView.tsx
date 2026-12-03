import { useState, useRef, useEffect } from "react";
import {
  Box, Typography, TextField, Button, Select, MenuItem,
  FormControl, CircularProgress, Alert, Avatar,
  IconButton, Menu, Drawer,
} from "@mui/material";
import AttachFileIcon from "@mui/icons-material/AttachFile";
import CloseIcon from "@mui/icons-material/Close";
import InsertDriveFileOutlinedIcon from "@mui/icons-material/InsertDriveFileOutlined";
import CloudUploadOutlinedIcon from "@mui/icons-material/CloudUploadOutlined";
import PersonOutlineOutlinedIcon from "@mui/icons-material/PersonOutlineOutlined";
import ConfirmationNumberOutlinedIcon from "@mui/icons-material/ConfirmationNumberOutlined";
import type { OrgMember } from "../lib/orgStore";
import {
  type CreateTicketPayload, type TicketAttachment,
  TicketPriority, TicketCategory, api,
} from "../lib/api";

const TextFieldAny = TextField as any;

const CATEGORIES: TicketCategory[] = [
  TicketCategory.General,
  TicketCategory.Bug,
  TicketCategory.Feature,
  TicketCategory.Technical,
  TicketCategory.Question,
  TicketCategory.Other,
];

const PRIORITIES: { value: TicketPriority; color: string; label: string }[] = [
  { value: TicketPriority.Low, color: "#10b981", label: "Low" },
  { value: TicketPriority.Medium, color: "#f59e0b", label: "Medium" },
  { value: TicketPriority.High, color: "#ef4444", label: "High" },
  { value: TicketPriority.Critical, color: "#a855f7", label: "Critical" },
];

function fmtFileSize(bytes: number) {
  if (!bytes) return "0 B";
  const k = 1024;
  const sizes = ["B", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`;
}

function isImageFile(type: string, url: string) {
  if (type && type.startsWith("image/")) return true;
  return /\.(png|jpe?g|gif|webp|svg)$/i.test(url);
}

interface Props {
  open: boolean;
  members: OrgMember[];
  myUserId?: string;
  token?: string;
  orgId?: string;
  onSubmit: (payload: CreateTicketPayload) => Promise<void>;
  onClose: () => void;
}

export function CreateTicketView({
  open,
  members,
  myUserId: _myUserId,
  token,
  orgId,
  onSubmit,
  onClose,
}: Props) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState<TicketCategory>(TicketCategory.General);
  const [priority, setPriority] = useState<TicketPriority>(TicketPriority.Medium);
  const [assignee, setAssignee] = useState<OrgMember | null>(null);
  const [attachments, setAttachments] = useState<TicketAttachment[]>([]);
  const [uploadingFiles, setUploadingFiles] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [assigneeAnchor, setAssigneeAnchor] = useState<null | HTMLElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Reset form cleanly whenever the panel opens
  useEffect(() => {
    if (open) {
      setTitle("");
      setDescription("");
      setCategory(TicketCategory.General);
      setPriority(TicketPriority.Medium);
      setAssignee(null);
      setAttachments([]);
      setUploadingFiles(false);
      setSubmitting(false);
      setError(null);
    }
  }, [open]);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0 || !token) return;
    setUploadingFiles(true);
    setError(null);
    try {
      const uploadedList: TicketAttachment[] = [];
      for (const file of Array.from(files)) {
        const res = await api.uploadFile(token, file, orgId);
        uploadedList.push({
          fileName: res.fileName,
          fileUrl: res.fileUrl,
          fileType: res.fileType,
          fileSize: res.fileSize,
        });
      }
      setAttachments((prev) => [...prev, ...uploadedList]);
    } catch (err: any) {
      setError(err.message || "Failed to upload file");
    } finally {
      setUploadingFiles(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!title.trim()) { setError("Title is required."); return; }
    if (!description.trim()) { setError("Description is required."); return; }
    setSubmitting(true);
    setError(null);
    try {
      await onSubmit({
        title: title.trim(),
        description: description.trim(),
        category,
        priority,
        assignedTo: assignee?.userId || undefined,
        attachments: attachments.length > 0 ? attachments : undefined,
      });
    } catch (err: any) {
      setError(err.message || "Failed to create ticket.");
      setSubmitting(false);
    }
  };

  return (
    <Drawer
      anchor="right"
      open={open}
      onClose={() => {
        if (!submitting) onClose();
      }}
      slotProps={{
        paper: {
          sx: {
            width: { xs: "100%", sm: 500, md: 560 },
            maxWidth: "100vw",
            display: "flex",
            flexDirection: "column",
            bgcolor: "background.paper",
            borderLeft: "1px solid",
            borderColor: "divider",
            boxShadow: "-12px 0 32px rgba(0,0,0,0.08)",
          },
        },
      }}
    >
      {/* Panel Header */}
      <Box
        sx={{
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          px: 3,
          py: 2,
          borderBottom: "1px solid",
          borderColor: "divider",
          bgcolor: "background.paper",
          flexShrink: 0,
        }}
      >
        <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
          <Box
            sx={{
              width: 34,
              height: 34,
              borderRadius: "9px",
              bgcolor: "action.hover",
              border: "1px solid",
              borderColor: "divider",
              color: "primary.main",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
            }}
          >
            <ConfirmationNumberOutlinedIcon sx={{ fontSize: 18 }} />
          </Box>
          <Box>
            <Typography variant="subtitle1" sx={{ fontWeight: 800, fontSize: "15.5px", lineHeight: 1.2 }}>
              New Ticket
            </Typography>
            <Typography variant="caption" color="text.secondary" sx={{ fontSize: "12px" }}>
              Fill in the details below to submit a ticket
            </Typography>
          </Box>
        </Box>

        <IconButton
          size="small"
          onClick={onClose}
          disabled={submitting}
          sx={{ color: "text.secondary" }}
        >
          <CloseIcon sx={{ fontSize: 19 }} />
        </IconButton>
      </Box>

      {error && (
        <Alert severity="error" onClose={() => setError(null)} sx={{ borderRadius: 0 }}>
          {error}
        </Alert>
      )}

      {/* Scrollable Panel Form Body */}
      <Box
        component="form"
        id="create-ticket-panel-form"
        onSubmit={handleSubmit}
        sx={{
          flexGrow: 1,
          minHeight: 0,
          overflowY: "auto",
          p: 3,
          display: "flex",
          flexDirection: "column",
          gap: 2.5,
        }}
      >
        {/* Ticket Title */}
        <Box>
          <Typography variant="caption" sx={{ fontWeight: 700, color: "text.secondary", display: "block", mb: 0.75 }}>
            Title *
          </Typography>
          <TextFieldAny
            fullWidth
            autoFocus
            size="small"
            placeholder="Brief summary of the issue or request"
            value={title}
            onChange={(e: any) => setTitle(e.target.value)}
            sx={{
              "& .MuiOutlinedInput-root": {
                borderRadius: "9px",
                fontWeight: 600,
                fontSize: "14px",
              },
            }}
          />
        </Box>

        {/* Properties Grid: Category, Priority, Assignee */}
        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" },
            gap: 2,
          }}
        >
          {/* Category */}
          <Box>
            <Typography variant="caption" sx={{ fontWeight: 700, color: "text.secondary", display: "block", mb: 0.75 }}>
              Category
            </Typography>
            <FormControl fullWidth size="small">
              <Select
                value={category}
                onChange={(e) => setCategory(e.target.value as TicketCategory)}
                sx={{
                  borderRadius: "9px",
                  fontSize: "13px",
                  fontWeight: 600,
                }}
              >
                {CATEGORIES.map((cat) => (
                  <MenuItem key={cat} value={cat} sx={{ fontSize: "13px" }}>
                    {cat}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Box>

          {/* Priority */}
          <Box>
            <Typography variant="caption" sx={{ fontWeight: 700, color: "text.secondary", display: "block", mb: 0.75 }}>
              Priority
            </Typography>
            <FormControl fullWidth size="small">
              <Select
                value={priority}
                onChange={(e) => setPriority(e.target.value as TicketPriority)}
                sx={{
                  borderRadius: "9px",
                  fontSize: "13px",
                  fontWeight: 600,
                  "& .MuiSelect-select": { display: "flex", alignItems: "center", gap: 1 },
                }}
              >
                {PRIORITIES.map((p) => (
                  <MenuItem key={p.value} value={p.value} sx={{ fontSize: "13px", gap: 1 }}>
                    <Box sx={{ width: 8, height: 8, borderRadius: "50%", bgcolor: p.color }} />
                    {p.label}
                  </MenuItem>
                ))}
              </Select>
            </FormControl>
          </Box>
        </Box>

        {/* Assignee Selector */}
        <Box>
          <Typography variant="caption" sx={{ fontWeight: 700, color: "text.secondary", display: "block", mb: 0.75 }}>
            Assignee
          </Typography>
          <Box
            onClick={(e) => setAssigneeAnchor(e.currentTarget)}
            sx={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              px: 1.5,
              py: 1,
              borderRadius: "9px",
              bgcolor: "background.default",
              border: "1px solid",
              borderColor: "divider",
              cursor: "pointer",
              transition: "border-color 0.15s ease",
              "&:hover": { borderColor: "text.secondary" },
            }}
          >
            <Box sx={{ display: "flex", alignItems: "center", gap: 1.25 }}>
              {assignee ? (
                <>
                  <Avatar src={assignee.avatarUrl} sx={{ width: 22, height: 22, fontSize: "11px" }}>
                    {assignee.username?.[0]?.toUpperCase()}
                  </Avatar>
                  <Typography variant="body2" sx={{ fontWeight: 600, fontSize: "13px" }}>
                    {assignee.username}
                  </Typography>
                </>
              ) : (
                <>
                  <PersonOutlineOutlinedIcon sx={{ fontSize: 18, color: "text.secondary" }} />
                  <Typography variant="body2" color="text.secondary" sx={{ fontSize: "13px" }}>
                    Unassigned (click to select member)
                  </Typography>
                </>
              )}
            </Box>
          </Box>

          <Menu
            anchorEl={assigneeAnchor}
            open={Boolean(assigneeAnchor)}
            onClose={() => setAssigneeAnchor(null)}
            slotProps={{ paper: { sx: { borderRadius: "10px", maxHeight: 280, minWidth: 220 } } }}
          >
            <MenuItem
              onClick={() => {
                setAssignee(null);
                setAssigneeAnchor(null);
              }}
              sx={{ fontSize: "13px", color: "text.secondary" }}
            >
              Unassigned
            </MenuItem>
            {members.map((m) => (
              <MenuItem
                key={m.userId}
                onClick={() => {
                  setAssignee(m);
                  setAssigneeAnchor(null);
                }}
                sx={{ fontSize: "13px", gap: 1.5 }}
              >
                <Avatar src={m.avatarUrl} sx={{ width: 22, height: 22, fontSize: "11px" }}>
                  {m.username?.[0]?.toUpperCase()}
                </Avatar>
                <Typography variant="body2" sx={{ fontWeight: 600 }}>
                  {m.username}
                </Typography>
              </MenuItem>
            ))}
          </Menu>
        </Box>

        {/* Description */}
        <Box>
          <Typography variant="caption" sx={{ fontWeight: 700, color: "text.secondary", display: "block", mb: 0.75 }}>
            Description *
          </Typography>
          <TextFieldAny
            fullWidth
            multiline
            minRows={5}
            placeholder="Add reproduction steps, expected behavior, or context..."
            value={description}
            onChange={(e: any) => setDescription(e.target.value)}
            sx={{
              "& .MuiOutlinedInput-root": {
                borderRadius: "9px",
                fontSize: "13.5px",
                lineHeight: 1.6,
              },
            }}
          />
        </Box>

        {/* Attachments */}
        <Box sx={{ pt: 1, borderTop: "1px solid", borderColor: "divider" }}>
          <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", mb: 1.5 }}>
            <Box sx={{ display: "flex", alignItems: "center", gap: 0.75 }}>
              <AttachFileIcon sx={{ fontSize: 17, color: "text.secondary" }} />
              <Typography variant="subtitle2" sx={{ fontWeight: 700, fontSize: "13px" }}>
                Attachments ({attachments.length})
              </Typography>
            </Box>

            <input
              type="file"
              multiple
              ref={fileInputRef}
              style={{ display: "none" }}
              onChange={handleFileUpload}
            />

            <Button
              size="small"
              variant="outlined"
              startIcon={uploadingFiles ? <CircularProgress size={13} /> : <AttachFileIcon sx={{ fontSize: 15 }} />}
              disabled={uploadingFiles}
              onClick={() => fileInputRef.current?.click()}
              sx={{ textTransform: "none", fontWeight: 600, fontSize: "12px", borderRadius: "7px" }}
            >
              {uploadingFiles ? "Uploading…" : "Attach files"}
            </Button>
          </Box>

          {attachments.length > 0 ? (
            <Box sx={{ display: "flex", flexDirection: "column", gap: 1 }}>
              {attachments.map((att, i) => {
                const isImg = isImageFile(att.fileType, att.fileUrl);
                return (
                  <Box
                    key={i}
                    sx={{
                      display: "flex",
                      alignItems: "center",
                      gap: 1.25,
                      p: 1,
                      borderRadius: "9px",
                      bgcolor: "action.hover",
                      border: "1px solid",
                      borderColor: "divider",
                    }}
                  >
                    {isImg ? (
                      <Box
                        component="img"
                        src={att.fileUrl}
                        alt={att.fileName}
                        sx={{ width: 36, height: 36, borderRadius: "6px", objectFit: "cover", flexShrink: 0 }}
                      />
                    ) : (
                      <Box
                        sx={{
                          width: 36,
                          height: 36,
                          borderRadius: "6px",
                          bgcolor: "background.paper",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          flexShrink: 0,
                          color: "text.secondary",
                        }}
                      >
                        <InsertDriveFileOutlinedIcon sx={{ fontSize: 20 }} />
                      </Box>
                    )}

                    <Box sx={{ minWidth: 0, flexGrow: 1 }}>
                      <Typography variant="body2" sx={{ fontWeight: 600, fontSize: "12.5px" }} noWrap title={att.fileName}>
                        {att.fileName}
                      </Typography>
                      <Typography variant="caption" color="text.secondary" sx={{ fontSize: "11px" }}>
                        {fmtFileSize(att.fileSize)}
                      </Typography>
                    </Box>

                    <IconButton
                      size="small"
                      onClick={() => setAttachments((prev) => prev.filter((_, idx) => idx !== i))}
                      sx={{ color: "text.secondary", "&:hover": { color: "error.main" } }}
                    >
                      <CloseIcon sx={{ fontSize: 16 }} />
                    </IconButton>
                  </Box>
                );
              })}
            </Box>
          ) : (
            <Box
              onClick={() => fileInputRef.current?.click()}
              sx={{
                border: "1px dashed",
                borderColor: "divider",
                borderRadius: "10px",
                p: 2.25,
                textAlign: "center",
                cursor: "pointer",
                transition: "border-color 0.15s ease",
                "&:hover": { borderColor: "primary.main", bgcolor: "action.hover" },
              }}
            >
              <CloudUploadOutlinedIcon sx={{ fontSize: 24, color: "text.secondary", mb: 0.25 }} />
              <Typography variant="body2" color="text.secondary" sx={{ fontSize: "12.5px", fontWeight: 500 }}>
                Click to upload screenshots, logs, or documents
              </Typography>
            </Box>
          )}
        </Box>
      </Box>

      {/* Sticky Panel Footer */}
      <Box
        sx={{
          display: "flex",
          alignItems: "center",
          justifyContent: "flex-end",
          gap: 1.5,
          px: 3,
          py: 2,
          borderTop: "1px solid",
          borderColor: "divider",
          bgcolor: "background.paper",
          flexShrink: 0,
        }}
      >
        <Button
          variant="outlined"
          size="small"
          onClick={onClose}
          disabled={submitting}
          sx={{
            textTransform: "none",
            color: "text.secondary",
            borderColor: "divider",
            fontWeight: 600,
            borderRadius: "8px",
            px: 2,
            py: 0.75,
          }}
        >
          Cancel
        </Button>
        <Button
          type="submit"
          form="create-ticket-panel-form"
          variant="contained"
          color="primary"
          size="small"
          disabled={submitting || uploadingFiles || !title.trim() || !description.trim()}
          endIcon={submitting ? <CircularProgress size={14} color="inherit" /> : null}
          sx={{
            textTransform: "none",
            fontWeight: 700,
            fontSize: "13px",
            px: 2.75,
            py: 0.8,
            borderRadius: "8px",
            boxShadow: "none",
          }}
        >
          {submitting ? "Creating..." : "Create Ticket"}
        </Button>
      </Box>
    </Drawer>
  );
}
