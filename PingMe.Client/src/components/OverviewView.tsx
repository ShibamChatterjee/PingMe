import {
  Box,
  Typography,
  Button,
  Chip,
  Paper,
} from "@mui/material";
import ChatBubbleOutlineOutlinedIcon from "@mui/icons-material/ChatBubbleOutlineOutlined";
import ArrowForwardIcon from "@mui/icons-material/ArrowForward";
import InsertDriveFileOutlinedIcon from "@mui/icons-material/InsertDriveFileOutlined";
import DrawOutlinedIcon from "@mui/icons-material/DrawOutlined";
import ForumOutlinedIcon from "@mui/icons-material/ForumOutlined";

import type { Group, MemberResponseDto, OrganizationResponseDto } from "../lib/api";
import type { ThemeKey } from "../theme";

interface Props {
  org: OrganizationResponseDto;
  members?: MemberResponseDto[];
  groups: Group[];
  username?: string;
  themeKey?: ThemeKey;
  onlineCount?: number;
  onlineUsers?: Set<string>;
  currentUserId?: string;
  onOpenGeneralChat: () => void;
  onOpenMembersSection?: () => void;
  onOpenFilesSection?: () => void;
  onOpenActivitySection?: () => void;
  onStartDm?: (userId: string) => void;
}

export function OverviewView({
  org,
  groups,
  username = "User",
  onOpenGeneralChat,
  onOpenFilesSection,
}: Props) {
  const generalGroup =
    groups.find((g) => g.name.toLowerCase() === "general") || groups[0];

  return (
    <Box
      sx={{
        flexGrow: 1,
        height: "100%",
        display: "flex",
        flexDirection: "column",
        bgcolor: "var(--theme-bg)",
        color: "var(--theme-text)",
        overflowY: "auto",
        p: { xs: 3, md: 5, lg: 6 },
      }}
    >
      {/* Local keyframes for subtle motion — respects reduced motion */}
      <style>{`
        @keyframes overviewFadeUp {
          from { opacity: 0; transform: translateY(10px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        @media (prefers-reduced-motion: reduce) {
          *, *::before, *::after {
            animation-duration: 0.001ms !important;
            transition-duration: 0.001ms !important;
          }
        }
      `}</style>

      <Box
        sx={{
          width: "100%",
          display: "flex",
          flexDirection: "column",
          gap: 4,
        }}
      >
        {/* ═══════════════════════════════════════════════════════════
            HEADER — Organization identity
            ═══════════════════════════════════════════════════════════ */}
        <Box
          sx={{
            display: "flex",
            flexDirection: { xs: "column", md: "row" },
            alignItems: { xs: "flex-start", md: "center" },
            justifyContent: "space-between",
            gap: 3,
            animation: "overviewFadeUp 0.5s cubic-bezier(0.16,1,0.3,1) both",
          }}
        >
          <Box
            sx={{
              display: "flex",
              alignItems: "center",
              gap: 2.5,
              minWidth: 0,
              flex: 1,
            }}
          >
            {/* Org mark */}
            <Box
              sx={{
                width: { xs: 56, sm: 65 },
                height: { xs: 56, sm: 65 },
                borderRadius: "16px",
                bgcolor: "var(--theme-card)",
                border: "1px solid var(--theme-border)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                overflow: "hidden",
                flexShrink: 0,
                boxShadow: "0 1px 2px rgba(0,0,0,0.04)",
              }}
            >
              {org.logoUrl ? (
                <img
                  src={org.logoUrl}
                  alt={org.name}
                  style={{ width: "100%", height: "100%", objectFit: "cover" }}
                  onError={(e) => {
                    (e.target as HTMLImageElement).style.display = "none";
                  }}
                />
              ) : (
                <Typography
                  sx={{
                    fontWeight: 800,
                    color: "var(--theme-primary)",
                    fontSize: { xs: "1.35rem", sm: "1.6rem" },
                    letterSpacing: "-0.02em",
                  }}
                >
                  {org.name ? org.name.substring(0, 2).toUpperCase() : "PM"}
                </Typography>
              )}
            </Box>

            {/* Titles */}
            <Box sx={{ minWidth: 0, flex: 1 }}>
              <Typography
                sx={{
                  fontSize: "11px",
                  fontWeight: 700,
                  color: "var(--theme-muted)",
                  textTransform: "uppercase",
                  letterSpacing: "0.08em",
                  mb: 0.75,
                }}
              >
                Welcome back, {username}
              </Typography>

              <Typography
                sx={{
                  fontWeight: 800,
                  letterSpacing: "-0.028em",
                  color: "var(--theme-text)",
                  fontSize: { xs: "1.6rem", sm: "2rem", md: "2.15rem" },
                  lineHeight: 1.15,
                  mb: 0.75,
                }}
              >
                {org.name}
              </Typography>
            </Box>
          </Box>

          {/* Primary CTA */}
          <Button
            variant="contained"
            startIcon={<ChatBubbleOutlineOutlinedIcon sx={{ fontSize: 18 }} />}
            endIcon={<ArrowForwardIcon sx={{ fontSize: 16 }} />}
            onClick={onOpenGeneralChat}
            sx={{
              flexShrink: 0,
              fontWeight: 700,
              textTransform: "none",
              px: 2.75,
              py: 1.15,
              borderRadius: "10px",
              fontSize: "13.5px",
              bgcolor: "var(--theme-primary)",
              color: "#FFFFFF",
              boxShadow: "none",
              transition:
                "background-color 0.18s ease, transform 0.12s ease, box-shadow 0.18s ease",
              "&:hover": {
                bgcolor: "var(--theme-primary-dark)",
                boxShadow: "0 6px 18px -6px rgba(var(--theme-primary-rgb), 0.5)",
              },
              "&:active": { transform: "scale(0.985)" },
            }}
          >
            Open #{generalGroup ? generalGroup.name : "general"}
          </Button>
        </Box>

        <Paper
          variant="outlined"
          elevation={0}
          sx={{
            position: "relative",
            p: 0,
            borderRadius: "18px",
            bgcolor: "var(--theme-surface)",
            borderColor: "var(--theme-border)",
            display: "flex",
            flexDirection: { xs: "column", md: "row" },
            alignItems: "stretch",
            justifyContent: "space-between",
            gap: 0,
            overflow: "hidden",
            animation: "overviewFadeUp 0.55s cubic-bezier(0.16,1,0.3,1) both",
            animationDelay: "0.08s",
          }}
        >
          {/* Left content */}
          <Box
            sx={{
              // flex: { xs: "1 1 auto", md: "1 1 55%" },
              p: { xs: 3, sm: 3.5, md: 4.5 },
              display: "flex",
              flexDirection: "column",
              justifyContent: "center",
              gap: 2,
              minWidth: 0,
            }}
          >
            <Chip
              label="Team collaboration"
              size="small"
              sx={{
                alignSelf: "flex-start",
                fontWeight: 700,
                fontSize: "11px",
                letterSpacing: "0.02em",
                height: 24,
                bgcolor: "var(--theme-card)",
                color: "var(--theme-primary)",
                border: "1px solid var(--theme-border)",
                borderRadius: "8px",
              }}
            />

            <Typography
              sx={{
                fontWeight: 800,
                letterSpacing: "-0.022em",
                color: "var(--theme-text)",
                fontSize: { xs: "1.35rem", md: "1.55rem" },
                lineHeight: 1.2,
              }}
            >
              Everything your team needs, in one workspace.
            </Typography>

            <Typography
              sx={{
                color: "var(--theme-muted)",
                lineHeight: 1.6,
                fontSize: "13.5px",
              }}
            >
              Collaborate in real time with channel threads, sketch diagrams on a
              live whiteboard, and securely share workspace documents — all
              end-to-end encrypted.
            </Typography>

            <Box sx={{ display: "flex", gap: 1.5, pt: 0.5, flexWrap: "wrap" }}>
              <Button
                variant="contained"
                onClick={onOpenGeneralChat}
                startIcon={<ChatBubbleOutlineOutlinedIcon sx={{ fontSize: 16 }} />}
                sx={{
                  fontWeight: 700,
                  textTransform: "none",
                  borderRadius: "9px",
                  px: 2.5,
                  py: 1,
                  fontSize: "13.5px",
                  bgcolor: "var(--theme-primary)",
                  color: "#FFFFFF",
                  boxShadow: "none",
                  transition: "background-color 0.18s ease, transform 0.12s ease",
                  "&:hover": {
                    bgcolor: "var(--theme-primary-dark)",
                    boxShadow: "none",
                  },
                  "&:active": { transform: "scale(0.985)" },
                }}
              >
                Start chatting
              </Button>

              {onOpenFilesSection && (
                <Button
                  variant="outlined"
                  onClick={onOpenFilesSection}
                  startIcon={<InsertDriveFileOutlinedIcon sx={{ fontSize: 16 }} />}
                  sx={{
                    fontWeight: 600,
                    textTransform: "none",
                    borderRadius: "9px",
                    px: 2.25,
                    py: 1,
                    fontSize: "13.5px",
                    color: "var(--theme-text)",
                    borderColor: "var(--theme-border)",
                    bgcolor: "transparent",
                    transition:
                      "background-color 0.18s ease, border-color 0.18s ease",
                    "&:hover": {
                      bgcolor: "var(--theme-card)",
                      borderColor: "var(--theme-muted)",
                    },
                  }}
                >
                  Explore files
                </Button>
              )}
            </Box>
          </Box>

          {/* Right — framed illustration */}
          <Box
            sx={{
              flex: { xs: "1 1 auto", md: "1 1 45%" },
              position: "relative",
              minHeight: { xs: 220, md: 280 },
              bgcolor: "var(--theme-card)",
              borderTop: { xs: "1px solid var(--theme-border)", md: "none" },
              borderLeft: { xs: "none", md: "1px solid var(--theme-border)" },
              overflow: "hidden",
            }}
          >
            <img
              src="/illustrations/guy_with_laptop.jpg"
              alt="Team collaboration"
              style={{
                width: "100%",
                height: "100%",
                objectFit: "cover",
                display: "block",
              }}
              onError={(e) => {
                (e.target as HTMLImageElement).src =
                  "/illustrations/workspace_hero.jpg";
              }}
            />
            {/* Soft inner edge tint to blend image into the surface */}
            <Box
              sx={{
                position: "absolute",
                inset: 0,
                pointerEvents: "none",
                boxShadow: "inset 0 0 0 1px rgba(0,0,0,0.02)",
              }}
            />
          </Box>
        </Paper>

        {/* ═══════════════════════════════════════════════════════════
            FEATURE CARDS WITH IMAGES
            ═══════════════════════════════════════════════════════════ */}
        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: { xs: "1fr", md: "1fr 1fr" },
            gap: 2.5,
            animation: "overviewFadeUp 0.65s cubic-bezier(0.16,1,0.3,1) both",
            animationDelay: "0.16s",
          }}
        >
          <FeatureCard
            image="/illustrations/workspace_hero.jpg"
            imageAlt="Real-time messaging"
            icon={<ForumOutlinedIcon sx={{ fontSize: 20 }} />}
            title="Real-time messaging & DMs"
            description="Instant channels with typing indicators, presence status, and end-to-end encrypted direct conversations."
            onClick={onOpenGeneralChat}
            ctaLabel="Open channel"
          />

          <FeatureCard
            image="/illustrations/whiteboard_diagrams.jpg"
            imageAlt="Whiteboard & diagrams"
            icon={<DrawOutlinedIcon sx={{ fontSize: 20 }} />}
            title="Whiteboard & diagrams"
            description="Sketch collaborative architecture, export high-resolution drawings, and store project assets securely."
            onClick={onOpenFilesSection}
            ctaLabel="Explore files"
          />
        </Box>
      </Box>
    </Box>
  );
}

/* ────────────────────────────────────────────────────────────────
   Sub-components
   ──────────────────────────────────────────────────────────────── */

function FeatureCard({
  image,
  imageAlt,
  icon,
  title,
  description,
  onClick,
  ctaLabel,
}: {
  image: string;
  imageAlt: string;
  icon: React.ReactNode;
  title: string;
  description: string;
  onClick?: () => void;
  ctaLabel?: string;
}) {
  return (
    <Paper
      variant="outlined"
      elevation={0}
      sx={{
        width: "100%",
        borderRadius: "16px",
        bgcolor: "var(--theme-card)",
        borderColor: "var(--theme-border)",
        display: "flex",
        flexDirection: "column",
        overflow: "hidden",
        transition:
          "transform 0.18s ease, border-color 0.18s ease, box-shadow 0.18s ease",
        "&:hover": {
          transform: "translateY(-3px)",
          borderColor: "var(--theme-muted)",
          boxShadow: "0 12px 28px -12px rgba(0,0,0,0.15)",
        },
      }}
    >
      {/* Card image header */}
      <Box
        sx={{
          position: "relative",
          width: "100%",
          height: { xs: 160, sm: 180, md: 180, lg: 200 },
          bgcolor: "var(--theme-surface)",
          borderBottom: "1px solid var(--theme-border)",
          overflow: "hidden",
        }}
      >
        <img
          src={image}
          alt={imageAlt}
          style={{
            width: "100%",
            height: "100%",
            objectFit: "cover",
            display: "block",
          }}
          onError={(e) => {
            (e.target as HTMLImageElement).style.display = "none";
          }}
        />
      </Box>

      <Box sx={{ p: 3, display: "flex", flexDirection: "column", gap: 2, flex: 1 }}>
        <Box
          sx={{
            width: 40,
            height: 40,
            borderRadius: "10px",
            bgcolor: "var(--theme-surface)",
            color: "var(--theme-text)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            flexShrink: 0,
          }}
        >
          {icon}
        </Box>

        <Box>
          <Typography
            sx={{
              fontWeight: 700,
              fontSize: "15px",
              color: "var(--theme-text)",
              mb: 0.75,
              letterSpacing: "-0.012em",
            }}
          >
            {title}
          </Typography>
          <Typography
            sx={{
              fontSize: "13px",
              color: "var(--theme-muted)",
              lineHeight: 1.6,
            }}
          >
            {description}
          </Typography>
        </Box>

        {ctaLabel && (
          <Box sx={{ mt: "auto", pt: 1 }}>
            <Button
              size="small"
              variant="text"
              onClick={onClick}
              sx={{
                textTransform: "none",
                fontSize: "12.5px",
                fontWeight: 600,
                color: "var(--theme-text)",
                p: 0,
                "&:hover": { bgcolor: "transparent", textDecoration: "underline" },
              }}
            >
              {ctaLabel} →
            </Button>
          </Box>
        )}
      </Box>
    </Paper>
  );
}