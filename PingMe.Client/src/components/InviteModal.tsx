import { useEffect, useState } from "react";
import {
  Drawer,
  Button,
  TextField,
  Typography,
  Alert,
  CircularProgress,
  FormControl,
  Select,
  MenuItem,
  Box,
  Tabs,
  Tab,
  Chip,
  IconButton,
} from "@mui/material";
import PersonAddOutlinedIcon from "@mui/icons-material/PersonAddOutlined";
import LinkOutlinedIcon from "@mui/icons-material/LinkOutlined";
import ContentCopyIcon from "@mui/icons-material/ContentCopy";
import DeleteIcon from "@mui/icons-material/Delete";
import AddIcon from "@mui/icons-material/Add";
import CheckIcon from "@mui/icons-material/Check";
import CloseIcon from "@mui/icons-material/Close";
import type { BuiltinOrgRole } from "../lib/permissions";
import type { WorkspaceGroup } from "../lib/orgStore";
import { RoleBadge } from "./RoleBadge";

const TextFieldAny = TextField as any;

interface InviteEntry {
  email: string;
  role: BuiltinOrgRole;
  initialGroupIds: string[];
}

interface Props {
  open: boolean;
  orgId: string;
  orgName: string;
  joinCode: string;
  groups: WorkspaceGroup[];
  onClose: () => void;
  onSendInvites: (
    invites: Array<{
      email: string;
      role: BuiltinOrgRole;
      initialGroupIds: string[];
    }>,
  ) => Promise<void>;
}

export function InviteModal({
  open,
  orgName,
  joinCode,
  groups,
  onClose,
  onSendInvites,
}: Props) {
  const [activeTab, setActiveTab] = useState<"bulk" | "link">("bulk");

  const [entries, setEntries] = useState<InviteEntry[]>([
    {
      email: "",
      role: "Member",
      initialGroupIds: groups.slice(0, 2).map((g) => g.id),
    },
  ]);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  const inviteLink = `https://pingme.io/join/${joinCode}`;

  // Reset form cleanly whenever the panel opens
  useEffect(() => {
    if (open) {
      setActiveTab("bulk");
      setEntries([
        {
          email: "",
          role: "Member",
          initialGroupIds: groups.slice(0, 2).map((g) => g.id),
        },
      ]);
      setLoading(false);
      setError(null);
      setSuccess(false);
      setCopiedLink(false);
    }
  }, [open, groups]);

  const handleAddRow = () => {
    setEntries((prev) => [
      ...prev,
      {
        email: "",
        role: "Member",
        initialGroupIds: groups.slice(0, 1).map((g) => g.id),
      },
    ]);
  };

  const handleRemoveRow = (index: number) => {
    if (entries.length > 1) {
      setEntries((prev) => prev.filter((_, i) => i !== index));
    }
  };

  const handleUpdateEntry = (index: number, field: keyof InviteEntry, value: any) => {
    setEntries((prev) => {
      const updated = [...prev];
      updated[index] = { ...updated[index], [field]: value };
      return updated;
    });
  };

  const handleToggleGroup = (entryIndex: number, groupId: string) => {
    const current = entries[entryIndex].initialGroupIds;
    const next = current.includes(groupId)
      ? current.filter((id) => id !== groupId)
      : [...current, groupId];
    handleUpdateEntry(entryIndex, "initialGroupIds", next);
  };

  const handleSubmit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const valid = entries.filter((entry) => entry.email.trim() && entry.email.includes("@"));
    if (valid.length === 0) {
      setError("Please enter at least one valid email address.");
      return;
    }

    setLoading(true);
    setError(null);
    try {
      await onSendInvites(valid);
      setSuccess(true);
      setTimeout(() => {
        onClose();
      }, 1500);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to send invitations.");
    } finally {
      setLoading(false);
    }
  };

  const handleCopyLink = () => {
    navigator.clipboard.writeText(inviteLink);
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2500);
  };

  const validCount = entries.filter((e) => e.email.trim()).length;

  return (
    <Drawer
      anchor="right"
      open={open}
      onClose={() => {
        if (!loading) onClose();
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
          px: 3,
          pt: 2,
          borderBottom: "1px solid",
          borderColor: "divider",
          bgcolor: "background.paper",
          flexShrink: 0,
        }}
      >
        <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", mb: 1.5 }}>
          <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, minWidth: 0 }}>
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
                flexShrink: 0,
              }}
            >
              <PersonAddOutlinedIcon sx={{ fontSize: 18 }} />
            </Box>
            <Box sx={{ minWidth: 0 }}>
              <Typography variant="subtitle1" sx={{ fontWeight: 800, fontSize: "15.5px", lineHeight: 1.2 }} noWrap>
                Invite People to {orgName}
              </Typography>
              <Typography variant="caption" color="text.secondary" sx={{ fontSize: "12px", display: "block" }}>
                Add teammates, group admins, or external guests.
              </Typography>
            </Box>
          </Box>

          <IconButton
            size="small"
            onClick={onClose}
            disabled={loading}
            sx={{ color: "text.secondary", ml: 1 }}
          >
            <CloseIcon sx={{ fontSize: 19 }} />
          </IconButton>
        </Box>

        <Tabs
          value={activeTab}
          onChange={(_, v) => setActiveTab(v)}
          sx={{ minHeight: 36 }}
        >
          <Tab
            value="bulk"
            label="Email Invitations"
            icon={<PersonAddOutlinedIcon sx={{ fontSize: 16 }} />}
            iconPosition="start"
            sx={{ minHeight: 36, py: 0.5, fontSize: "12px", textTransform: "none", fontWeight: 700 }}
          />
          <Tab
            value="link"
            label="Shareable Workspace Link"
            icon={<LinkOutlinedIcon sx={{ fontSize: 16 }} />}
            iconPosition="start"
            sx={{ minHeight: 36, py: 0.5, fontSize: "12px", textTransform: "none", fontWeight: 700 }}
          />
        </Tabs>
      </Box>

      {error && (
        <Alert severity="error" onClose={() => setError(null)} sx={{ borderRadius: 0 }}>
          {error}
        </Alert>
      )}
      {success && (
        <Alert severity="success" sx={{ borderRadius: 0 }}>
          Invitations sent! Invited users will receive their onboarding link with pre-assigned roles and channels.
        </Alert>
      )}

      {/* Scrollable Panel Form Body */}
      <Box
        component={activeTab === "bulk" ? "form" : "div"}
        id="invite-people-panel-form"
        onSubmit={activeTab === "bulk" ? handleSubmit : undefined}
        sx={{
          flexGrow: 1,
          minHeight: 0,
          overflowY: "auto",
          p: 3,
          display: "flex",
          flexDirection: "column",
          gap: 2.25,
        }}
      >
        {activeTab === "bulk" && (
          <>
            <Box sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
              {entries.map((entry, idx) => (
                <Box
                  key={idx}
                  sx={{
                    p: 2,
                    borderRadius: "10px",
                    bgcolor: "background.default",
                    border: "1px solid",
                    borderColor: "divider",
                    display: "flex",
                    flexDirection: "column",
                    gap: 1.5,
                  }}
                >
                  <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                    <Typography variant="caption" sx={{ fontWeight: 700, color: "text.secondary" }}>
                      Invitee #{idx + 1}
                    </Typography>
                    {entries.length > 1 && (
                      <IconButton
                        size="small"
                        color="error"
                        onClick={() => handleRemoveRow(idx)}
                        disabled={loading || success}
                        sx={{ p: 0.25 }}
                      >
                        <DeleteIcon sx={{ fontSize: 17 }} />
                      </IconButton>
                    )}
                  </Box>

                  <Box
                    sx={{
                      display: "grid",
                      gridTemplateColumns: { xs: "1fr", sm: "1fr 150px" },
                      gap: 1.5,
                    }}
                  >
                    <Box>
                      <Typography variant="caption" sx={{ fontWeight: 700, color: "text.secondary", display: "block", mb: 0.5 }}>
                        Email Address *
                      </Typography>
                      <TextFieldAny
                        placeholder="colleague@company.com"
                        type="email"
                        size="small"
                        fullWidth
                        autoFocus={idx === 0}
                        value={entry.email}
                        onChange={(e: any) => handleUpdateEntry(idx, "email", e.target.value)}
                        required
                        disabled={loading || success}
                        sx={{
                          "& .MuiOutlinedInput-root": {
                            borderRadius: "9px",
                            fontSize: "13.5px",
                            bgcolor: "background.paper",
                          },
                        }}
                      />
                    </Box>

                    <Box>
                      <Typography variant="caption" sx={{ fontWeight: 700, color: "text.secondary", display: "block", mb: 0.5 }}>
                        Workspace Role
                      </Typography>
                      <FormControl fullWidth size="small">
                        <Select
                          value={entry.role}
                          onChange={(e) =>
                            handleUpdateEntry(idx, "role", e.target.value as BuiltinOrgRole)
                          }
                          disabled={loading || success}
                          sx={{
                            borderRadius: "9px",
                            bgcolor: "background.paper",
                            fontSize: "13px",
                          }}
                        >
                          <MenuItem value="Member">
                            <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                              <RoleBadge role="Member" size="small" />
                            </Box>
                          </MenuItem>
                          <MenuItem value="Manager">
                            <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                              <RoleBadge role="Manager" size="small" />
                            </Box>
                          </MenuItem>
                        </Select>
                      </FormControl>
                    </Box>
                  </Box>

                  {groups.length > 0 && (
                    <Box>
                      <Typography variant="caption" sx={{ fontWeight: 700, color: "text.secondary", display: "block", mb: 0.75 }}>
                        Initial Channels / Groups
                      </Typography>
                      <Box sx={{ display: "flex", flexWrap: "wrap", gap: 0.75 }}>
                        {groups.map((grp) => {
                          const isSelected = entry.initialGroupIds.includes(grp.id);
                          return (
                            <Chip
                              key={grp.id}
                              label={grp.visibility === "private" ? `🔒 #${grp.name}` : `#${grp.name}`}
                              size="small"
                              clickable
                              color={isSelected ? "primary" : "default"}
                              variant={isSelected ? "filled" : "outlined"}
                              onClick={() => handleToggleGroup(idx, grp.id)}
                              sx={{
                                fontSize: "11.5px",
                                fontWeight: 600,
                                borderRadius: "6px",
                              }}
                            />
                          );
                        })}
                      </Box>
                    </Box>
                  )}
                </Box>
              ))}
            </Box>

            <Box sx={{ display: "flex", justifyContent: "flex-start" }}>
              <Button
                size="small"
                variant="outlined"
                startIcon={<AddIcon />}
                onClick={handleAddRow}
                disabled={loading || success}
                sx={{
                  fontSize: "12px",
                  textTransform: "none",
                  fontWeight: 700,
                  borderRadius: "8px",
                  borderColor: "divider",
                }}
              >
                Add Another Invitee
              </Button>
            </Box>
          </>
        )}

        {activeTab === "link" && (
          <Box sx={{ display: "flex", flexDirection: "column", gap: 2.25 }}>
            <Typography variant="body2" color="text.secondary" sx={{ fontSize: "13px" }}>
              Anyone with this link can join <strong>{orgName}</strong> with default Member access.
            </Typography>

            <Box
              sx={{
                p: 2,
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                bgcolor: "background.default",
                border: "1px solid",
                borderColor: "divider",
                borderRadius: "9px",
                gap: 2,
              }}
            >
              <Box sx={{ minWidth: 0, overflow: "hidden" }}>
                <Typography variant="caption" color="text.secondary" sx={{ fontWeight: 700, display: "block", mb: 0.25 }}>
                  Active Workspace Invite URL
                </Typography>
                <Typography
                  variant="body2"
                  sx={{
                    fontFamily: "monospace",
                    fontWeight: 700,
                    color: "primary.main",
                    textOverflow: "ellipsis",
                    overflow: "hidden",
                    whiteSpace: "nowrap",
                    fontSize: "13px",
                  }}
                >
                  {inviteLink}
                </Typography>
              </Box>

              <Button
                variant={copiedLink ? "contained" : "outlined"}
                color={copiedLink ? "success" : "primary"}
                size="small"
                onClick={handleCopyLink}
                startIcon={copiedLink ? <CheckIcon /> : <ContentCopyIcon />}
                sx={{ flexShrink: 0, textTransform: "none", fontWeight: 700, borderRadius: "8px" }}
              >
                {copiedLink ? "Copied Link!" : "Copy Link"}
              </Button>
            </Box>

            <Box sx={{ p: 2, bgcolor: "background.default", border: "1px solid", borderColor: "divider", borderRadius: "9px" }}>
              <Typography variant="caption" sx={{ fontWeight: 700, color: "text.primary", display: "block", mb: 0.5 }}>
                Security & Expiry
              </Typography>
              <Typography variant="caption" color="text.secondary" sx={{ lineHeight: 1.5, display: "block" }}>
                Join links expire in 7 days by default. You can revoke or rotate workspace join codes at any time in Workspace Settings &gt; Security.
              </Typography>
            </Box>
          </Box>
        )}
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
          disabled={loading}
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
          {activeTab === "link" ? "Close" : "Cancel"}
        </Button>

        {activeTab === "bulk" && (
          <Button
            type="submit"
            form="invite-people-panel-form"
            disabled={loading || success || validCount === 0}
            variant="contained"
            color="primary"
            size="small"
            endIcon={loading ? <CircularProgress size={14} color="inherit" /> : null}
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
            {loading ? "Sending..." : `Send ${validCount || 1} Invitation(s)`}
          </Button>
        )}
      </Box>
    </Drawer>
  );
}
