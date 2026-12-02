import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Box,
  Typography,
  Button,
  TextField,
  Chip,
  Alert,
  CircularProgress,
  InputAdornment,
  Paper,
  Card,
  CardContent,
  Divider,
  MenuItem,
  Checkbox,
  FormControlLabel,
} from "@mui/material";
import ArrowBackIcon from "@mui/icons-material/ArrowBack";
import TagIcon from "@mui/icons-material/Tag";
import BusinessIcon from "@mui/icons-material/Business";
import GroupAddOutlinedIcon from "@mui/icons-material/GroupAddOutlined";
import AddIcon from "@mui/icons-material/Add";
import ArrowForwardIcon from "@mui/icons-material/ArrowForward";
import PeopleAltOutlinedIcon from "@mui/icons-material/PeopleAltOutlined";
import DomainIcon from "@mui/icons-material/Domain";
import LogoutOutlinedIcon from "@mui/icons-material/LogoutOutlined";
import type { OrganizationResponseDto } from "../lib/api";

const TextFieldAny = TextField as any;

interface Props {
  initialMode?: "hub" | "join" | "create";
  hasActiveOrg?: boolean;
  allOrgs?: OrganizationResponseDto[];
  username?: string;
  onSelectOrg?: (org: OrganizationResponseDto) => void;
  onBackToWorkspace?: () => void;
  onLogout?: () => void;
  onCreateWorkspace: (
    name: string,
    description: string,
    logoUrl?: string,
    industry?: string,
    slug?: string,
    starterChannels?: string[]
  ) => Promise<void>;
  onJoinWorkspace: (code: string) => Promise<void>;
}

function generateSlug(name: string) {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-");
}

const INDUSTRY_OPTIONS = [
  "Software & Technology",
  "Product & Design",
  "Finance & Banking",
  "Healthcare & Life Sciences",
  "Education & Non-Profit",
  "Media & Entertainment",
  "Consulting & Agency",
  "Other / General",
];

export function WorkspaceHubView({
  initialMode = "hub",
  hasActiveOrg = false,
  allOrgs = [],
  username = "there",
  onSelectOrg,
  onBackToWorkspace,
  onLogout,
  onCreateWorkspace,
  onJoinWorkspace,
}: Props) {
  const [mode, setMode] = useState<"hub" | "create">(initialMode === "create" ? "create" : "hub");
  const [createStep, setCreateStep] = useState<1 | 2>(1);

  // Create Form state
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [industry, setIndustry] = useState("Software & Technology");
  const [customSlug, setCustomSlug] = useState("");
  const [slugEdited, setSlugEdited] = useState(false);
  const [ownerConfirmed, setOwnerConfirmed] = useState(false);
  const [starterChannels, setStarterChannels] = useState<string[]>([
    "general",
    "announcements",
    "random",
  ]);
  const [newChannelInput, setNewChannelInput] = useState("");

  // Join Form state
  const [joinCode, setJoinCode] = useState("");

  // Submission state
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const displaySlug = slugEdited ? customSlug : generateSlug(name) || "my-team";

  const handleNameChange = (val: string) => {
    setName(val);
    if (!slugEdited) {
      setCustomSlug(generateSlug(val));
    }
  };

  const handleAddChannel = () => {
    const clean = newChannelInput.trim().toLowerCase().replace(/[^a-z0-9-]/g, "");
    if (clean && !starterChannels.includes(clean)) {
      setStarterChannels([...starterChannels, clean]);
      setNewChannelInput("");
    }
  };

  const handleRemoveChannel = (ch: string) => {
    if (starterChannels.length > 1) {
      setStarterChannels(starterChannels.filter((c) => c !== ch));
    }
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setLoading(true);
    setError(null);
    try {
      await onCreateWorkspace(
        name.trim(),
        description.trim(),
        undefined,
        industry,
        displaySlug,
        starterChannels
      );
    } catch (err: any) {
      setError(err?.message || "Failed to create workspace. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleJoinSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!joinCode.trim()) return;
    setLoading(true);
    setError(null);
    try {
      await onJoinWorkspace(joinCode.trim().toUpperCase());
    } catch (err: any) {
      setError(err?.message || "Invalid invite code or unable to join workspace.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box
      sx={{
        flex: 1,
        overflowY: "auto",
        bgcolor: "background.default",
        color: "text.primary",
        p: { xs: 2.5, sm: 4, md: 6 },
      }}
    >
        <Box sx={{ maxWidth: 940, width: "100%", mx: "auto", display: "flex", flexDirection: "column", gap: 3.5 }}>
          {/* Top Header & Navigation */}
          <Box sx={{ pb: 3, borderBottom: "1px solid", borderColor: "divider" }}>
            {hasActiveOrg && onBackToWorkspace && (
              <Button
                variant="text"
                size="small"
                startIcon={<ArrowBackIcon sx={{ fontSize: 16 }} />}
                onClick={onBackToWorkspace}
                sx={{ fontWeight: 700, textTransform: "none", color: "text.secondary", mb: 2, p: 0 }}
              >
                Return to Active Workspace
              </Button>
            )}

            <Box sx={{ display: "flex", alignItems: "flex-start", justifyContent: "space-between", gap: 2, flexWrap: "wrap", mb: 1 }}>
              <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
                <Box
                  sx={{
                    width: 36,
                    height: 36,
                    borderRadius: "8px",
                    bgcolor: "primary.main",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    color: "primary.contrastText",
                    fontWeight: 900,
                    fontSize: "18px",
                  }}
                >
                  P
                </Box>
                <Typography variant="h4" sx={{ fontWeight: 800, letterSpacing: "-0.02em" }}>
                  Workspace Hub
                </Typography>
              </Box>

              {onLogout && (
                <Button
                  variant="outlined"
                  color="inherit"
                  size="small"
                  startIcon={<LogoutOutlinedIcon sx={{ fontSize: 16 }} />}
                  onClick={onLogout}
                  sx={{
                    fontWeight: 700,
                    textTransform: "none",
                    borderRadius: "8px",
                    borderColor: "divider",
                    color: "text.secondary",
                    py: 0.6,
                    px: 1.75,
                    transition: "all 0.15s ease",
                    "&:hover": {
                      borderColor: "error.main",
                      color: "error.main",
                      bgcolor: "action.hover",
                    },
                  }}
                >
                  Log Out
                </Button>
              )}
            </Box>

            <Typography variant="body1" color="text.secondary" sx={{ fontSize: "15px" }}>
              Welcome, <strong>{username}</strong>. Connect with your team by joining an existing workspace or launching an assigned organization.
            </Typography>
          </Box>

          {error && (
            <Alert severity="error" onClose={() => setError(null)} sx={{ borderRadius: "8px" }}>
              {error}
            </Alert>
          )}

          {/* ── Mode 1: Main Hub (Join + Existing Orgs + Gated Setup) ── */}
          <AnimatePresence mode="wait">
            {mode === "hub" && (
                <motion.div
                  key="hub"
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -12 }}
                  transition={{ duration: 0.25 }}
                  style={{ display: "flex", flexDirection: "column", gap: 28 }}
                >
                  {/* 1. Existing Workspaces (if user belongs to any) */}
                  {allOrgs.length > 0 && (
                    <Box>
                      <Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: 2 }}>
                        <DomainIcon sx={{ fontSize: 20, color: "primary.main" }} />
                        <Typography variant="h6" sx={{ fontWeight: 800 }}>
                          Your Assigned Workspaces ({allOrgs.length})
                        </Typography>
                      </Box>

                      <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" }, gap: 2 }}>
                        {allOrgs.map((org) => (
                          <Card
                            key={org.id}
                            variant="outlined"
                            sx={{
                              borderRadius: "12px",
                              bgcolor: "background.paper",
                              transition: "all 0.15s ease",
                              display: "flex",
                              flexDirection: "column",
                              justifyContent: "space-between",
                              "&:hover": { borderColor: "primary.main", boxShadow: "0 4px 16px rgba(0,0,0,0.08)" },
                            }}
                          >
                            <CardContent sx={{ p: 2.5 }}>
                              <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, mb: 1.5 }}>
                                {org.logoUrl ? (
                                  <Box
                                    component="img"
                                    src={org.logoUrl}
                                    sx={{ width: 40, height: 40, borderRadius: "8px", objectFit: "cover" }}
                                  />
                                ) : (
                                  <Box
                                    sx={{
                                      width: 40,
                                      height: 40,
                                      borderRadius: "8px",
                                      bgcolor: "primary.main",
                                      color: "primary.contrastText",
                                      display: "flex",
                                      alignItems: "center",
                                      justifyContent: "center",
                                      fontWeight: 800,
                                      fontSize: "16px",
                                    }}
                                  >
                                    {org.name.slice(0, 1).toUpperCase()}
                                  </Box>
                                )}
                                <Box sx={{ minWidth: 0 }}>
                                  <Typography variant="subtitle1" sx={{ fontWeight: 800, lineHeight: 1.2 }} noWrap>
                                    {org.name}
                                  </Typography>
                                  <Typography variant="caption" color="text.secondary" sx={{ fontSize: "11px" }} noWrap>
                                    {window.location.host}/{org.slug || org.name.toLowerCase().replace(/\s+/g, "-")}
                                  </Typography>
                                </Box>
                              </Box>

                              <Box sx={{ display: "flex", alignItems: "center", gap: 1, mt: 2 }}>
                                <Chip
                                  label={org.myRole || "Member"}
                                  size="small"
                                  color={org.myRole?.toLowerCase() === "owner" ? "primary" : "default"}
                                  variant="outlined"
                                  sx={{ height: 22, fontSize: "11px", fontWeight: 700 }}
                                />
                                <Box sx={{ display: "flex", alignItems: "center", gap: 0.5, color: "text.secondary" }}>
                                  <PeopleAltOutlinedIcon sx={{ fontSize: 14 }} />
                                  <Typography variant="caption" sx={{ fontSize: "12px", fontWeight: 600 }}>
                                    {org.industry || "General Workspace"}
                                  </Typography>
                                </Box>
                              </Box>
                            </CardContent>

                            <Box sx={{ p: 2, pt: 0 }}>
                              <Button
                                variant="contained"
                                fullWidth
                                size="small"
                                endIcon={<ArrowForwardIcon sx={{ fontSize: 16 }} />}
                                onClick={() => onSelectOrg?.(org)}
                                sx={{
                                  fontWeight: 700,
                                  textTransform: "none",
                                  borderRadius: "8px",
                                  py: 0.85,
                                }}
                              >
                                Launch Workspace
                              </Button>
                            </Box>
                          </Card>
                        ))}
                      </Box>
                    </Box>
                  )}

                    {/* 2 & 3. Side-by-side Professional Join / Create Workspace Grid */}
            <Box
                    sx={{
                      display: "grid",
                      gridTemplateColumns: { xs: "1fr", md: "1.15fr 0.85fr" },
                      gap: 3,
                      alignItems: "stretch",
                    }}
                  >
                      {/* Join an Existing Workspace */}
                      <Paper
                        variant="outlined"
                        sx={{
                          p: { xs: 3, sm: 3.75 },
                          borderRadius: "16px",
                          bgcolor: "background.paper",
                          border: "1.5px solid",
                          borderColor: "divider",
                          boxShadow: "0 4px 20px rgba(0,0,0,0.03)",
                          display: "flex",
                          flexDirection: "column",
                          justifyContent: "space-between",
                        }}
                      >
                        <Box>
                          <Box sx={{ display: "flex", alignItems: "flex-start", gap: 2, mb: 2.5 }}>
                            <Box
                              sx={{
                                width: 46,
                                height: 46,
                                borderRadius: "12px",
                                bgcolor: "rgba(37, 99, 235, 0.12)",
                                color: "primary.main",
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                                flexShrink: 0,
                              }}
                            >
                              <GroupAddOutlinedIcon sx={{ fontSize: 24 }} />
                            </Box>
                            <Box>
                              <Typography variant="h6" sx={{ fontWeight: 800, fontSize: "1.1rem" }}>
                                Join an Existing Workspace
                              </Typography>
                              <Typography variant="body2" color="text.secondary" sx={{ fontSize: "13.5px", mt: 0.5, lineHeight: 1.55 }}>
                                Enter the invite code shared by your team administrator to jump straight into channels and encrypted chats.
                              </Typography>
                            </Box>
                          </Box>

                          <form onSubmit={handleJoinSubmit}>
                            <Box sx={{ display: "flex", flexDirection: { xs: "column", sm: "row" }, gap: 1.5, mt: 2 }}>
                              <TextFieldAny
                                placeholder="e.g. ACME-2026"
                                value={joinCode}
                                onChange={(e: any) => setJoinCode(e.target.value.toUpperCase())}
                                disabled={loading}
                                size="small"
                                fullWidth
                                sx={{
                                  "& .MuiOutlinedInput-root": {
                                    borderRadius: "10px",
                                    fontWeight: 700,
                                    letterSpacing: "0.05em",
                                  },
                                }}
                                InputProps={{
                                  startAdornment: (
                                    <InputAdornment position="start">
                                      <TagIcon sx={{ fontSize: 18, color: "text.secondary" }} />
                                    </InputAdornment>
                                  ),
                                }}
                              />
                              <Button
                                type="submit"
                                variant="contained"
                                disabled={loading || !joinCode.trim()}
                                sx={{
                                  fontWeight: 700,
                                  textTransform: "none",
                                  px: 3,
                                  borderRadius: "10px",
                                  py: { xs: 1.1, sm: 0 },
                                  whiteSpace: "nowrap",
                                }}
                              >
                                {loading ? <CircularProgress size={20} color="inherit" /> : "Join Workspace"}
                              </Button>
                            </Box>
                          </form>
                        </Box>

                <Typography variant="caption" color="text.secondary" sx={{ display: "block", mt: 2.5, fontSize: "12px" }}>
                          Tip: If you received an email invitation link, opening it automatically connects you.
                        </Typography>
                      </Paper>

                      {/* Create a New Workspace */}
                      <Paper
                        variant="outlined"
                        sx={{
                          p: { xs: 3, sm: 3.75 },
                          borderRadius: "16px",
                          bgcolor: "background.paper",
                          border: "1.5px solid",
                          borderColor: "divider",
                          boxShadow: "0 4px 20px rgba(0,0,0,0.03)",
                          display: "flex",
                          flexDirection: "column",
                          justifyContent: "space-between",
                          gap: 2.5,
                        }}
                      >
                        <Box>
                          <Box
                            sx={{
                              width: 46,
                              height: 46,
                              borderRadius: "12px",
                              bgcolor: "action.hover",
                              color: "primary.main",
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "center",
                              border: "1px solid",
                              borderColor: "divider",
                              mb: 2.25,
                            }}
                          >
                          <BusinessIcon sx={{ fontSize: 23 }} />
                        </Box>
                        <Typography variant="h6" sx={{ fontWeight: 800, fontSize: "1.1rem", mb: 0.5 }}>
                          Create a New Workspace
                        </Typography>
                        <Typography variant="body2" color="text.secondary" sx={{ fontSize: "13.5px", lineHeight: 1.55 }}>
                          Set up a dedicated organization for your company or project with custom channels, roles, and optional ticketing.
                        </Typography>
                      </Box>

                        <Button
                  variant="outlined"
                        color="primary"
                        fullWidth
                        onClick={() => {
                          setMode("create");
                          setCreateStep(1);
                          setError(null);
                        }}
                        startIcon={<AddIcon sx={{ fontSize: 18 }} />}
                        sx={{
                          fontWeight: 700,
                          textTransform: "none",
                          borderRadius: "10px",
                          py: 1.15,
                        }}
                      >
                  Create Workspace
          </Button>
        </Paper>
      </Box>
    </motion.div>
  )
}

{/* ── Mode 2: Gated Guided Organization Setup ── */ }
{
  mode === "create" && (
    <motion.div
      key="create"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -12 }}
      transition={{ duration: 0.25 }}
    >
      <Paper
        variant="outlined"
        sx={{
          p: { xs: 3, sm: 4.5 },
          borderRadius: "14px",
          bgcolor: "background.paper",
          border: "1px solid",
          borderColor: "divider",
        }}
      >
        {/* Back to Hub Header */}
        <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", mb: 3, pb: 2, borderBottom: "1px solid", borderColor: "divider" }}>
          <Box>
            <Button
              variant="text"
              size="small"
              startIcon={<ArrowBackIcon sx={{ fontSize: 16 }} />}
              onClick={() => setMode("hub")}
              sx={{ fontWeight: 700, textTransform: "none", color: "text.secondary", p: 0, mb: 0.5 }}
            >
              Cancel & Back to Hub
            </Button>
            <Typography variant="h5" sx={{ fontWeight: 800 }}>
              Create a New Organization
            </Typography>
          </Box>

          <Box sx={{ display: "flex", gap: 1 }}>
            <Chip
              label="Step 1: Details"
              size="small"
              color={createStep === 1 ? "primary" : "default"}
              variant={createStep === 1 ? "filled" : "outlined"}
              sx={{ fontWeight: 700, fontSize: "11px" }}
            />
            <Chip
              label="Step 2: Configuration"
              size="small"
              color={createStep === 2 ? "primary" : "default"}
              variant={createStep === 2 ? "filled" : "outlined"}
              sx={{ fontWeight: 700, fontSize: "11px" }}
            />
          </Box>
        </Box>

        <form onSubmit={handleCreateSubmit}>
          {createStep === 1 && (
            <Box sx={{ display: "flex", flexDirection: "column", gap: 2.5 }}>
              <Box>
                <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 0.75 }}>
                  Organization Name *
                </Typography>
                <TextFieldAny
                  placeholder="e.g. Acme Corporation or CloudScale Technologies"
                  value={name}
                  onChange={(e: any) => handleNameChange(e.target.value)}
                  fullWidth
                  size="small"
                  required
                  autoFocus
                />
                <Typography variant="caption" color="text.secondary">
                  This is the official public name your team members will see.
                </Typography>
              </Box>

              <Box>
                <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 0.75 }}>
                  Industry / Team Type
                </Typography>
                <TextFieldAny
                  select
                  value={industry}
                  onChange={(e: any) => setIndustry(e.target.value)}
                  fullWidth
                  size="small"
                >
                  {INDUSTRY_OPTIONS.map((opt) => (
                    <MenuItem key={opt} value={opt}>
                      {opt}
                    </MenuItem>
                  ))}
                </TextFieldAny>
              </Box>

              <Box>
                <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 0.75 }}>
                  Description (Optional)
                </Typography>
                <TextFieldAny
                  placeholder="Briefly describe your company or department..."
                  value={description}
                  onChange={(e: any) => setDescription(e.target.value)}
                  fullWidth
                  size="small"
                  multiline
                  rows={2}
                />
              </Box>

              <Box sx={{ display: "flex", justifyContent: "flex-end", gap: 1.5, mt: 2 }}>
                <Button
                  variant="text"
                  onClick={() => setMode("hub")}
                  sx={{ textTransform: "none", fontWeight: 700 }}
                >
                  Cancel
                </Button>
                <Button
                  variant="contained"
                  disabled={!name.trim()}
                  onClick={() => setCreateStep(2)}
                  endIcon={<ArrowForwardIcon sx={{ fontSize: 16 }} />}
                  sx={{ textTransform: "none", fontWeight: 700, px: 3, borderRadius: "8px" }}
                >
                  Continue to Channels
                </Button>
              </Box>
            </Box>
          )}

          {createStep === 2 && (
            <Box sx={{ display: "flex", flexDirection: "column", gap: 3 }}>
              <Box>
                <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 0.75 }}>
                  Workspace URL Subdomain
                </Typography>
                <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                  <Typography variant="body2" color="text.secondary" sx={{ fontWeight: 600 }}>
                    {window.location.host}/
                  </Typography>
                  <TextFieldAny
                    value={displaySlug}
                    onChange={(e: any) => {
                      setCustomSlug(generateSlug(e.target.value));
                      setSlugEdited(true);
                    }}
                    size="small"
                    sx={{ flexGrow: 1 }}
                  />
                </Box>
              </Box>

              <Box>
                <Typography variant="subtitle2" sx={{ fontWeight: 700, mb: 0.75 }}>
                  Starter Channels
                </Typography>
                <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1, mb: 1.5 }}>
                  {starterChannels.map((ch) => (
                    <Chip
                      key={ch}
                      label={`#${ch}`}
                      onDelete={starterChannels.length > 1 ? () => handleRemoveChannel(ch) : undefined}
                      size="small"
                      sx={{ fontWeight: 700 }}
                    />
                  ))}
                </Box>
                <Box sx={{ display: "flex", gap: 1 }}>
                  <TextFieldAny
                    placeholder="Add channel (e.g. dev, design)..."
                    value={newChannelInput}
                    onChange={(e: any) => setNewChannelInput(e.target.value)}
                    onKeyDown={(e: any) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        handleAddChannel();
                      }
                    }}
                    size="small"
                    sx={{ maxWidth: 260 }}
                  />
                  <Button
                    variant="outlined"
                    onClick={handleAddChannel}
                    disabled={!newChannelInput.trim()}
                    sx={{ textTransform: "none", fontWeight: 700 }}
                  >
                    Add
                  </Button>
                </Box>
              </Box>

              <Divider />

              <Box sx={{ bgcolor: "action.hover", p: 2, borderRadius: "8px" }}>
                <FormControlLabel
                  control={
                    <Checkbox
                      checked={ownerConfirmed}
                      onChange={(e) => setOwnerConfirmed(e.target.checked)}
                      color="primary"
                    />
                  }
                  label={
                    <Typography variant="body2" sx={{ fontWeight: 600, fontSize: "13px" }}>
                      I confirm that I am authorized to establish <strong>{name}</strong>. I will be assigned as the Workspace Owner.
                    </Typography>
                  }
                />
              </Box>

              <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mt: 1 }}>
                <Button
                  variant="text"
                  onClick={() => setCreateStep(1)}
                  startIcon={<ArrowBackIcon sx={{ fontSize: 16 }} />}
                  sx={{ textTransform: "none", fontWeight: 700 }}
                >
                  Back
                </Button>
                <Button
                  type="submit"
                  variant="contained"
                  disabled={loading || !ownerConfirmed}
                  sx={{ textTransform: "none", fontWeight: 700, px: 3, borderRadius: "8px" }}
                >
                  {loading ? <CircularProgress size={20} color="inherit" /> : "Complete Setup & Launch"}
                </Button>
              </Box>
            </Box>
          )}
        </form>
      </Paper>
    </motion.div>
  )
}
        </AnimatePresence >
      </Box >
    </Box >
  );
}
