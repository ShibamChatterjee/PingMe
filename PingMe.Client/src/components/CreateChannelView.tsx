import React, { useState, useMemo, useEffect } from "react";
import {
  Box,
  Typography,
  TextField,
  Button,
  Switch,
  FormControl,
  Select,
  MenuItem,
  RadioGroup,
  FormControlLabel,
  Radio,
  Autocomplete,
  Chip,
  Alert,
  CircularProgress,
  Drawer,
  IconButton,
} from "@mui/material";
import TagIcon from "@mui/icons-material/Tag";
import LockOutlinedIcon from "@mui/icons-material/LockOutlined";
import CloseIcon from "@mui/icons-material/Close";
import type { FullOrganization, OrgMember } from "../lib/orgStore";
import { Avatar as CustomAvatar } from "./Avatar";
import { RoleBadge } from "./RoleBadge";

const TextFieldAny = TextField as any;
const AutocompleteAny = Autocomplete as any;

interface Props {
  open: boolean;
  org: FullOrganization;
  myUserId: string;
  onClose: () => void;
  onCreateGroup: (group: {
    name: string;
    description: string;
    visibility: "public" | "private";
    groupManagerId: string;
    memberUserIds: string[];
  }) => Promise<any>;
  onChannelCreated?: (newGroup: any) => void;
}

export function CreateChannelView({
  open,
  org,
  myUserId,
  onClose,
  onCreateGroup,
  onChannelCreated,
}: Props) {
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [isPrivate, setIsPrivate] = useState(false);
  const [memberSelectionType, setMemberSelectionType] = useState<"all" | "custom">("all");
  const [groupManagerId, setGroupManagerId] = useState<string>(myUserId);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const eligibleMembers = useMemo(() => {
    return org.members.filter((m) => !m.isSuspended);
  }, [org.members]);

  const creatorMember = useMemo(() => {
    return eligibleMembers.find((m) => m.userId === myUserId) || eligibleMembers[0];
  }, [eligibleMembers, myUserId]);

  const [selectedMembers, setSelectedMembers] = useState<OrgMember[]>(() => {
    return creatorMember ? [creatorMember] : [];
  });

  // Reset form cleanly whenever the panel opens
  useEffect(() => {
    if (open) {
      setName("");
      setDescription("");
      setIsPrivate(false);
      setMemberSelectionType("all");
      setGroupManagerId(myUserId);
      setSelectedMembers(creatorMember ? [creatorMember] : []);
      setLoading(false);
      setError(null);
    }
  }, [open, myUserId, creatorMember]);

  const formattedName = useMemo(() => {
    return name.trim().toLowerCase().replace(/\s+/g, "-").replace(/[^a-z0-9-_]/g, "");
  }, [name]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formattedName) {
      setError("Please provide a valid channel name.");
      return;
    }

    setLoading(true);
    setError(null);

    let finalMemberIds: string[];
    if (memberSelectionType === "all") {
      finalMemberIds = eligibleMembers.map((m) => m.userId);
    } else {
      const ids = new Set(selectedMembers.map((m) => m.userId));
      ids.add(myUserId);
      if (groupManagerId) ids.add(groupManagerId);
      finalMemberIds = Array.from(ids);
    }

    try {
      const res = await onCreateGroup({
        name: formattedName,
        description: description.trim(),
        visibility: isPrivate ? "private" : "public",
        groupManagerId,
        memberUserIds: finalMemberIds,
      });

      if (onChannelCreated) {
        onChannelCreated(res);
      } else {
        onClose();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create channel.");
      setLoading(false);
    }
  };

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
        <Box sx={{ display: "flex", alignItems: "center", gap: 1.5, minWidth: 0 }}>
          <Box
            sx={{
              width: 34,
              height: 34,
              borderRadius: "9px",
              bgcolor: "action.hover",
              border: "1px solid",
              borderColor: "divider",
              color: isPrivate ? "warning.main" : "primary.main",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              flexShrink: 0,
            }}
          >
            {isPrivate ? <LockOutlinedIcon sx={{ fontSize: 18 }} /> : <TagIcon sx={{ fontSize: 18 }} />}
          </Box>
          <Box sx={{ minWidth: 0 }}>
            <Typography variant="subtitle1" sx={{ fontWeight: 800, fontSize: "15.5px", lineHeight: 1.2 }}>
              Create a channel
            </Typography>
            <Typography variant="caption" color="text.secondary" sx={{ fontSize: "12px", display: "block" }}>
              Communication around a specific topic, department, or project.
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

      {error && (
        <Alert severity="error" onClose={() => setError(null)} sx={{ borderRadius: 0 }}>
          {error}
        </Alert>
      )}

      {/* Scrollable Panel Form Body */}
      <Box
        component="form"
        id="create-channel-panel-form"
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
        {/* Channel Name */}
        <Box>
          <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 0.75 }}>
            <Typography variant="caption" sx={{ fontWeight: 700, color: "text.secondary" }}>
              Channel Name *
            </Typography>
            {formattedName && (
              <Typography variant="caption" sx={{ fontWeight: 700, color: "primary.main", fontSize: "11.5px" }}>
                Preview: #{formattedName}
              </Typography>
            )}
          </Box>
          <TextFieldAny
            placeholder="e.g. plan-launch, frontend-team"
            value={name}
            onChange={(e: any) => setName(e.target.value)}
            disabled={loading}
            autoFocus
            required
            fullWidth
            size="small"
            InputProps={{
              startAdornment: (
                <TagIcon sx={{ fontSize: 17, color: "text.secondary", mr: 0.75 }} />
              ),
              sx: { borderRadius: "9px", fontWeight: 600, fontSize: "14px" },
            }}
          />
          <Typography variant="caption" color="text.secondary" sx={{ display: "block", mt: 0.5, fontSize: "11.5px" }}>
            Channels use lowercase letters, numbers, and hyphens.
          </Typography>
        </Box>

        {/* Channel Manager */}
        <Box>
          <Typography variant="caption" sx={{ fontWeight: 700, color: "text.secondary", display: "block", mb: 0.75 }}>
            Channel Manager
          </Typography>
          <FormControl fullWidth size="small">
            <Select
              value={groupManagerId}
              onChange={(e) => setGroupManagerId(e.target.value)}
              disabled={loading}
              sx={{ borderRadius: "9px", fontSize: "13px", fontWeight: 600 }}
            >
              {eligibleMembers.map((m) => (
                <MenuItem key={m.userId} value={m.userId}>
                  <Box sx={{ display: "flex", alignItems: "center", gap: 1.25, width: "100%" }}>
                    <CustomAvatar name={m.username} src={m.avatarUrl} size={22} />
                    <Typography variant="body2" sx={{ fontWeight: 600, flexGrow: 1, fontSize: "13px" }} noWrap>
                      {m.username} {m.userId === myUserId && "(You)"}
                    </Typography>
                    <RoleBadge role={m.role} />
                  </Box>
                </MenuItem>
              ))}
            </Select>
          </FormControl>
        </Box>

        {/* Description */}
        <Box>
          <Typography variant="caption" sx={{ fontWeight: 700, color: "text.secondary", display: "block", mb: 0.75 }}>
            Description <Typography component="span" sx={{ color: "text.secondary", fontWeight: 400, fontSize: "11.5px" }}>(optional)</Typography>
          </Typography>
          <TextFieldAny
            placeholder="What's this channel about? e.g. Daily standups"
            value={description}
            onChange={(e: any) => setDescription(e.target.value)}
            disabled={loading}
            fullWidth
            multiline
            minRows={3}
            sx={{
              "& .MuiOutlinedInput-root": {
                borderRadius: "9px",
                fontSize: "13.5px",
                lineHeight: 1.6,
              },
            }}
          />
        </Box>

        {/* Visibility & Privacy */}
        <Box>
          <Typography variant="caption" sx={{ fontWeight: 700, color: "text.secondary", display: "block", mb: 0.75 }}>
            Visibility & Privacy
          </Typography>
          <Box
            sx={{
              p: 2,
              borderRadius: "9px",
              bgcolor: "background.default",
              border: "1px solid",
              borderColor: isPrivate ? "warning.main" : "divider",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 2,
            }}
          >
            <Box>
              <Box sx={{ display: "flex", alignItems: "center", gap: 0.75, mb: 0.25 }}>
                {isPrivate ? (
                  <LockOutlinedIcon sx={{ fontSize: 17, color: "warning.main" }} />
                ) : (
                  <TagIcon sx={{ fontSize: 17, color: "text.primary" }} />
                )}
                <Typography variant="subtitle2" sx={{ fontWeight: 700, color: isPrivate ? "warning.dark" : "text.primary", fontSize: "13.5px" }}>
                  {isPrivate ? "Private Channel" : "Public Channel"}
                </Typography>
              </Box>
              <Typography variant="caption" color="text.secondary" sx={{ display: "block", lineHeight: 1.4 }}>
                {isPrivate
                  ? "Only invited teammates can access or view this channel."
                  : "Any member of your workspace can view and join."}
              </Typography>
            </Box>

            <Switch
              checked={isPrivate}
              onChange={(e) => setIsPrivate(e.target.checked)}
              color="warning"
              disabled={loading}
            />
          </Box>
        </Box>

        {/* Channel Access & Membership */}
        <Box sx={{ pt: 1, borderTop: "1px solid", borderColor: "divider" }}>
          <Typography variant="caption" sx={{ fontWeight: 700, color: "text.secondary", display: "block", mb: 1 }}>
            Channel Access & Membership
          </Typography>
          <RadioGroup
            value={memberSelectionType}
            onChange={(e) => setMemberSelectionType(e.target.value as "all" | "custom")}
            sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" }, gap: 1.5 }}
          >
            <Box
              sx={{
                px: 1.75,
                py: 1.25,
                borderRadius: "9px",
                border: "1px solid",
                borderColor: memberSelectionType === "all" ? "primary.main" : "divider",
                bgcolor: memberSelectionType === "all" ? "action.selected" : "background.default",
                cursor: "pointer",
              }}
              onClick={() => setMemberSelectionType("all")}
            >
              <FormControlLabel
                value="all"
                control={<Radio size="small" />}
                label={
                  <Box>
                    <Typography variant="body2" sx={{ fontWeight: 700, fontSize: "13px" }}>
                      All members ({eligibleMembers.length})
                    </Typography>
                  </Box>
                }
                sx={{ width: "100%", m: 0 }}
              />
            </Box>

            <Box
              sx={{
                px: 1.75,
                py: 1.25,
                borderRadius: "9px",
                border: "1px solid",
                borderColor: memberSelectionType === "custom" ? "primary.main" : "divider",
                bgcolor: memberSelectionType === "custom" ? "action.selected" : "background.default",
                cursor: "pointer",
              }}
              onClick={() => setMemberSelectionType("custom")}
            >
              <FormControlLabel
                value="custom"
                control={<Radio size="small" />}
                label={
                  <Box>
                    <Typography variant="body2" sx={{ fontWeight: 700, fontSize: "13px" }}>
                      Specific members
                    </Typography>
                  </Box>
                }
                sx={{ width: "100%", m: 0 }}
              />
            </Box>
          </RadioGroup>

          {memberSelectionType === "custom" && (
            <Box sx={{ mt: 2 }}>
              <AutocompleteAny
                multiple
                size="small"
                options={eligibleMembers}
                getOptionLabel={(option: OrgMember) => option.username}
                value={selectedMembers}
                onChange={(_: any, newValue: OrgMember[]) => {
                  const hasCreator = newValue.some((m) => m.userId === myUserId);
                  if (!hasCreator && creatorMember) {
                    setSelectedMembers([creatorMember, ...newValue]);
                  } else {
                    setSelectedMembers(newValue);
                  }
                }}
                isOptionEqualToValue={(option: OrgMember, val: OrgMember) => option.userId === val.userId}
                renderTags={(value: OrgMember[], getTagProps: any) =>
                  value.map((option: OrgMember, index: number) => {
                    const isSelf = option.userId === myUserId;
                    return (
                      <Chip
                        {...getTagProps({ index })}
                        key={option.userId}
                        avatar={<CustomAvatar name={option.username} src={option.avatarUrl} size={18} />}
                        label={`${option.username}${isSelf ? " (You)" : ""}`}
                        size="small"
                        onDelete={isSelf ? undefined : getTagProps({ index }).onDelete}
                        sx={{ borderRadius: "6px", height: 26, fontSize: "12px" }}
                      />
                    );
                  })
                }
                renderOption={(props: any, option: OrgMember) => (
                  <li {...props} key={option.userId}>
                    <Box sx={{ display: "flex", alignItems: "center", gap: 1.25, width: "100%" }}>
                      <CustomAvatar name={option.username} src={option.avatarUrl} size={22} />
                      <Typography variant="body2" sx={{ fontWeight: 600, flexGrow: 1, fontSize: "13px" }}>
                        {option.username} {option.userId === myUserId && "(You)"}
                      </Typography>
                      <RoleBadge role={option.role} />
                    </Box>
                  </li>
                )}
                renderInput={(params: any) => (
                  <TextFieldAny
                    {...params}
                    placeholder="Search & add teammates..."
                    InputProps={{
                      ...params.InputProps,
                      sx: { borderRadius: "9px", fontSize: "13px" },
                    }}
                  />
                )}
              />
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
          Cancel
        </Button>
        <Button
          type="submit"
          form="create-channel-panel-form"
          variant="contained"
          color="primary"
          size="small"
          disabled={loading || !formattedName}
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
          {loading ? "Creating..." : "Create Channel"}
        </Button>
      </Box>
    </Drawer>
  );
}
