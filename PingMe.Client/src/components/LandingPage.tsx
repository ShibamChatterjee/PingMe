import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Box, Typography, Button } from "@mui/material";
import {
  ArrowRight,
  Bell,
  Check,
  CheckCheck,
  Clock,
  FileText,
  Hash,
  Home,
  Layers,
  Lock,
  MessageCircle,
  Mic,
  MonitorUp,
  PenTool,
  PhoneCall,
  Plus,
  Search,
  ShieldCheck,
  Ticket,
  Users,
  Video,
  Zap,
} from "lucide-react";

interface LandingPageProps {
  onGetStarted: () => void;
  onSignIn: () => void;
}

type TopCategory = "knowledge" | "people" | "process" | "platform";
type HeroMockTab = "overview" | "chat" | "tickets";

const PINGME_PRIMARY = "#0F172A";
const PINGME_DARK = "#0F172A";
const PINGME_ACCENT = "#2563EB";
const PINGME_TEXT = "#0F172A";
const PINGME_MUTED = "#475569";
const PINGME_LINK = "#2563EB";
const PINGME_BORDER = "#E2E8F0";

const CATEGORY_TABS: {
  id: TopCategory;
  label: string;
  headline: string;
  subheadline: string;
  items: {
    id: string;
    title: string;
    desc: string;
    linkLabel: string;
    channel: string;
  }[];
}[] = [
  {
    id: "people",
    label: "People",
    headline: "Let your team connect like people",
    subheadline:
      "PingMe's conversational workspace makes collaborating instant across channels, direct messages, and HD calls.",
    items: [
      {
        id: "channels",
        title: "It all starts with a channel.",
        desc: "Public and private channels keep engineering, product, and announcements organized with scoped SignalR delivery.",
        linkLabel: "Start with channels",
        channel: "product-engineering",
      },
      {
        id: "calls",
        title: "When talking is easier than typing…",
        desc: "Launch peer-to-peer HD voice & video calls with one-click screen sharing powered by WebRTC and TURN.",
        linkLabel: "Try HD calling",
        channel: "design-sync-call",
      },
      {
        id: "presence",
        title: "Real-time presence & unread sync.",
        desc: "Redis Pub/Sub powers instant online status dots, typing indicators, read receipts, and unread badges everywhere.",
        linkLabel: "Explore live sync",
        channel: "announcements",
      },
    ],
  },
  {
    id: "knowledge",
    label: "Knowledge",
    headline: "Keep ideas and files in one place",
    subheadline:
      "Brainstorm on shared Excalidraw whiteboards and attach screenshots, docs, and logs up to 25 MB.",
    items: [
      {
        id: "whiteboard",
        title: "Collaborative Excalidraw canvases.",
        desc: "Sketch system architecture, UI wireframes, and sprint flows right inside your workspace without leaving PingMe.",
        linkLabel: "Open whiteboard",
        channel: "architecture-board",
      },
      {
        id: "files",
        title: "25 MB secure file & media sharing.",
        desc: "Drag and drop images, PDFs, and build artifacts into any chat or ticket with automatic preview rendering.",
        linkLabel: "Share files",
        channel: "release-assets",
      },
      {
        id: "formatting",
        title: "Rich messages, emojis & GIFs.",
        desc: "Express clearly with formatted code blocks, reactions, emoji picker, and instant GIF search.",
        linkLabel: "See messaging",
        channel: "general",
      },
    ],
  },
  {
    id: "process",
    label: "Process",
    headline: "Track work without leaving chat",
    subheadline:
      "Turn conversations into actionable tickets with priorities, assignees, comments, and live status updates.",
    items: [
      {
        id: "tickets",
        title: "Built-in workspace ticketing.",
        desc: "Toggle a full issue tracker per organization — create tickets from a slide-over panel and assign teammates fast.",
        linkLabel: "View tickets",
        channel: "support-triage",
      },
      {
        id: "roles",
        title: "Structured roles & permissions.",
        desc: "Manage Owners, Admins, Moderators, and Members with workspace policies, suspension controls, and invite codes.",
        linkLabel: "Manage roles",
        channel: "workspace-admin",
      },
      {
        id: "orgs",
        title: "Multi-organization rail switching.",
        desc: "Switch between different company or project workspaces in one click from the left organization rail.",
        linkLabel: "Launch workspace",
        channel: "acme-hq",
      },
    ],
  },
  {
    id: "platform",
    label: "Security",
    headline: "Private by design on every layer",
    subheadline:
      "Client-side libsodium encryption, JWT authentication, and org-isolated SignalR channels keep team data safe.",
    items: [
      {
        id: "e2ee",
        title: "Libsodium client-side E2EE.",
        desc: "Identity keys are derived on your device so message content stays protected from end to end.",
        linkLabel: "Learn about E2EE",
        channel: "security-vault",
      },
      {
        id: "auth",
        title: "Google SSO & Redis OTP recovery.",
        desc: "Sign in smoothly with Google OAuth 2.0 or email/password with Redis-backed 6-digit OTP password reset.",
        linkLabel: "Sign in now",
        channel: "identity-access",
      },
      {
        id: "isolation",
        title: "Organization-scoped isolation.",
        desc: "Every channel and notification stream is strictly scoped per organization and validated on every hub request.",
        linkLabel: "Get started",
        channel: "compliance",
      },
    ],
  },
];

const FEATURE_CARDS = [
  {
    icon: Zap,
    title: "Instant SignalR + Redis Sync",
    desc: "Sub-second WebSocket messaging, live presence dots, typing indicators, and persistent unread counts.",
    tag: "Real-Time",
  },
  {
    icon: ShieldCheck,
    title: "Libsodium End-to-End Encryption",
    desc: "Client-side keypair derivation ensures private DMs and group channels remain encrypted.",
    tag: "Security",
  },
  {
    icon: Video,
    title: "HD Voice, Video & Screen Share",
    desc: "Peer-to-peer WebRTC calling with TURN fallback, live call controls, and in-chat call logs.",
    tag: "Calling",
  },
  {
    icon: Layers,
    title: "Multi-Org Workspaces & RBAC",
    desc: "Switch organizations via the left rail, configure starter channels, and invite via 8-char code.",
    tag: "Workspaces",
  },
  {
    icon: Ticket,
    title: "Integrated Support Ticketing",
    desc: "Create tickets in a clean side panel, set priorities, assign members, and attach files.",
    tag: "Tickets",
  },
  {
    icon: PenTool,
    title: "Excalidraw & 25 MB File Sharing",
    desc: "Collaborate on interactive whiteboards and share documents, images, and logs seamlessly.",
    tag: "Collaboration",
  },
];

const fadeUp = {
  hidden: { opacity: 0, y: 18 },
  visible: (delay = 0) => ({
    opacity: 1,
    y: 0,
    transition: { duration: 0.45, delay, ease: [0.16, 1, 0.3, 1] as const },
  }),
};

export function LandingPage({ onGetStarted, onSignIn }: LandingPageProps) {
  const [heroTab, setHeroTab] = useState<HeroMockTab>("chat");
  const [activeCat, setActiveCat] = useState<TopCategory>("people");
  const [activeSubIdx, setActiveSubIdx] = useState(0);
  const [deliveryStep, setDeliveryStep] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setDeliveryStep((prev) => (prev + 1) % 4);
    }, 2000);
    return () => clearInterval(timer);
  }, []);

  const currentCat = CATEGORY_TABS.find((c) => c.id === activeCat) || CATEGORY_TABS[0];
  const currentItem = currentCat.items[activeSubIdx] || currentCat.items[0];

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <Box
      sx={{
        height: "100dvh",
        width: "100%",
        overflowY: "auto",
        overflowX: "hidden",
        bgcolor: "#FFFFFF",
        color: PINGME_TEXT,
        scrollBehavior: "smooth",
      }}
    >
      {/* ═══════════════════════════════════════════════════════════════════════
          WHITE EXECUTIVE NAVBAR
          ═══════════════════════════════════════════════════════════════════════ */}
      <Box
        component="header"
        sx={{
          position: "sticky",
          top: 0,
          zIndex: 40,
          bgcolor: "#FFFFFF",
          borderBottom: `1px solid ${PINGME_BORDER}`,
        }}
      >
        <Box
          sx={{
            maxWidth: 1240,
            mx: "auto",
            px: { xs: 2, sm: 4 },
            height: { xs: 64, sm: 72 },
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 2,
          }}
        >
          {/* Left: PingMe Brand + Links */}
          <Box sx={{ display: "flex", alignItems: "center", gap: { xs: 2, md: 4 } }}>
            <Box sx={{ display: "flex", alignItems: "center", gap: 1.15, cursor: "pointer" }} onClick={() => scrollToSection("hero")}>
              {/* PingMe Geometric Brand Mark */}
              <Box
                sx={{
                  position: "relative",
                  width: 34,
                  height: 34,
                  borderRadius: "9px",
                  bgcolor: PINGME_DARK,
                  color: "#FFFFFF",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontWeight: 900,
                  fontSize: "17px",
                  flexShrink: 0,
                }}
              >
                P
                <Box
                  sx={{
                    position: "absolute",
                    bottom: -2,
                    right: -2,
                    width: 10,
                    height: 10,
                    borderRadius: "50%",
                    bgcolor: "#10B981",
                    border: "2px solid #FFFFFF",
                  }}
                />
              </Box>
              <Typography sx={{ fontWeight: 900, fontSize: { xs: "18px", sm: "20px" }, letterSpacing: "-0.03em", color: PINGME_TEXT }}>
                PingMe
              </Typography>
            </Box>

            <Box sx={{ display: { xs: "none", md: "flex" }, alignItems: "center", gap: 3 }}>
              {[
                { label: "Product", id: "showcase" },
                { label: "Features", id: "all-features" },
                { label: "Security", id: "showcase", onExtra: () => setActiveCat("platform") },
                { label: "Workflow", id: "workflow" },
              ].map((nav) => (
                <Typography
                  key={nav.label}
                  onClick={() => {
                    if (nav.onExtra) nav.onExtra();
                    scrollToSection(nav.id);
                  }}
                  sx={{
                    fontSize: "14.5px",
                    fontWeight: 700,
                    color: PINGME_TEXT,
                    cursor: "pointer",
                    "&:hover": { color: PINGME_ACCENT },
                  }}
                >
                  {nav.label}
                </Typography>
              ))}
            </Box>
          </Box>

          {/* Right: Sign in + Outlined + Solid Navy GET STARTED */}
          <Box sx={{ display: "flex", alignItems: "center", gap: { xs: 1, sm: 1.5 }, flexShrink: 0 }}>
            <Button
              variant="text"
              onClick={onSignIn}
              sx={{
                color: PINGME_TEXT,
                fontWeight: 700,
                fontSize: { xs: "13px", sm: "14px" },
                textTransform: "none",
                px: { xs: 1, sm: 1.5 },
                minWidth: "auto",
                "&:hover": { bgcolor: "#F8FAFC", color: PINGME_ACCENT },
              }}
            >
              Sign in
            </Button>

            <Button
              variant="outlined"
              onClick={() => scrollToSection("all-features")}
              sx={{
                display: { xs: "none", sm: "inline-flex" },
                color: PINGME_PRIMARY,
                borderColor: "#CBD5E1",
                fontWeight: 700,
                fontSize: "12.5px",
                letterSpacing: "0.04em",
                px: 2,
                py: 0.9,
                borderRadius: "6px",
                "&:hover": {
                  borderColor: PINGME_PRIMARY,
                  bgcolor: "#F8FAFC",
                },
              }}
            >
              EXPLORE FEATURES
            </Button>

            <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
              <Button
                variant="contained"
                onClick={onGetStarted}
                sx={{
                  bgcolor: PINGME_ACCENT,
                  color: "#FFFFFF",
                  fontWeight: 700,
                  fontSize: { xs: "12px", sm: "12.5px" },
                  letterSpacing: "0.04em",
                  px: { xs: 1.75, sm: 2.25 },
                  py: { xs: 0.85, sm: 0.95 },
                  borderRadius: "6px",
                  boxShadow: "none",
                  whiteSpace: "nowrap",
                  "&:hover": { bgcolor: "#1D4ED8", boxShadow: "none" },
                }}
              >
                GET STARTED
              </Button>
            </motion.div>
          </Box>
        </Box>
      </Box>

      {/* ═══════════════════════════════════════════════════════════════════════
          HERO SECTION (CENTERED LAYOUT + PINGME APP MOCKUP)
          ═══════════════════════════════════════════════════════════════════════ */}
      <Box
        id="hero"
        sx={{
          bgcolor: "#FFFFFF",
          pt: { xs: 5, sm: 7, md: 8 },
          pb: { xs: 4, md: 6 },
          px: { xs: 2, sm: 4 },
          textAlign: "center",
          position: "relative",
        }}
      >
        <Box sx={{ maxWidth: 960, mx: "auto" }}>
          <motion.div initial="hidden" animate="visible" custom={0} variants={fadeUp}>
            <Typography
              component="h1"
              sx={{
                fontWeight: 900,
                color: PINGME_TEXT,
                fontSize: { xs: "2.15rem", sm: "3.1rem", md: "3.85rem" },
                lineHeight: 1.08,
                letterSpacing: "-0.035em",
                mb: 2,
              }}
            >
              Where conversations
              <br />
              feel instant.
            </Typography>
          </motion.div>

          <motion.div initial="hidden" animate="visible" custom={0.08} variants={fadeUp}>
            <Typography
              sx={{
                color: PINGME_MUTED,
                fontSize: { xs: "15px", sm: "17.5px" },
                lineHeight: 1.55,
                maxWidth: 640,
                mx: "auto",
                mb: 3.5,
                fontWeight: 400,
              }}
            >
              PingMe connects your workspace with real-time SignalR channels, client-side encryption, HD calls, and tickets.
            </Typography>
          </motion.div>

          <motion.div initial="hidden" animate="visible" custom={0.14} variants={fadeUp}>
            <Box
              sx={{
                display: "flex",
                flexDirection: { xs: "column", sm: "row" },
                justifyContent: "center",
                alignItems: "center",
                gap: 1.5,
                mb: 3.5,
              }}
            >
              <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }} style={{ width: "auto" }}>
                <Button
                  variant="contained"
                  onClick={onGetStarted}
                  sx={{
                    bgcolor: PINGME_ACCENT,
                    color: "#FFFFFF",
                    fontWeight: 700,
                    fontSize: "13.5px",
                    letterSpacing: "0.05em",
                    px: 3.75,
                    py: 1.55,
                    borderRadius: "6px",
                    boxShadow: "none",
                    minWidth: { xs: 240, sm: 175 },
                    "&:hover": { bgcolor: "#1D4ED8", boxShadow: "none" },
                  }}
                >
                  GET STARTED
                </Button>
              </motion.div>

              <Button
                variant="outlined"
                onClick={() => scrollToSection("showcase")}
                endIcon={<ArrowRight size={15} />}
                sx={{
                  color: PINGME_PRIMARY,
                  borderColor: "#CBD5E1",
                  bgcolor: "#FFFFFF",
                  fontWeight: 700,
                  fontSize: "13.5px",
                  letterSpacing: "0.05em",
                  px: 3.25,
                  py: 1.5,
                  borderRadius: "6px",
                  minWidth: { xs: 240, sm: "auto" },
                  "&:hover": { borderColor: PINGME_PRIMARY, bgcolor: "#F8FAFC" },
                }}
              >
                EXPLORE PINGME
              </Button>
            </Box>
          </motion.div>

          {/* Subtle capability badges strip */}
          <motion.div initial="hidden" animate="visible" custom={0.2} variants={fadeUp}>
            <Box
              sx={{
                display: "flex",
                flexWrap: "wrap",
                alignItems: "center",
                justifyContent: "center",
                gap: { xs: 1.5, sm: 3.5 },
                mb: { xs: 4, sm: 5 },
                color: PINGME_MUTED,
              }}
            >
              <Typography sx={{ fontSize: "12.5px", fontWeight: 600, color: "#64748B" }}>
                Powered by
              </Typography>
              {["SignalR WebSockets", "Redis Pub/Sub", "Libsodium E2EE", "WebRTC HD Calls"].map((tech) => (
                <Typography
                  key={tech}
                  sx={{
                    fontSize: { xs: "12.5px", sm: "13.5px" },
                    fontWeight: 800,
                    color: "#334155",
                    letterSpacing: "-0.01em",
                  }}
                >
                  {tech}
                </Typography>
              ))}
            </Box>
          </motion.div>
        </Box>

        {/* ═════════════════════════════════════════════════════════════════════
            CENTERED SLATE-FRAMED PINGME WORKSPACE MOCKUP
            ═════════════════════════════════════════════════════════════════════ */}
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.65, delay: 0.22, ease: [0.16, 1, 0.3, 1] }}
        >
          <Box
            sx={{
              maxWidth: 960,
              mx: "auto",
              bgcolor: PINGME_DARK,
              borderRadius: { xs: "12px", sm: "16px" },
              p: { xs: "8px", sm: "10px" },
              boxShadow: "0 28px 60px -15px rgba(15,23,42,0.25)",
              textAlign: "left",
            }}
          >
            {/* Window Top Bar */}
            <Box
              sx={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                px: { xs: 1, sm: 1.5 },
                pb: 1,
                gap: 1.5,
              }}
            >
              <Box sx={{ display: "flex", alignItems: "center", gap: 0.75, flexShrink: 0 }}>
                <Box sx={{ width: 10, height: 10, borderRadius: "50%", bgcolor: "#EF4444" }} />
                <Box sx={{ width: 10, height: 10, borderRadius: "50%", bgcolor: "#F59E0B" }} />
                <Box sx={{ width: 10, height: 10, borderRadius: "50%", bgcolor: "#10B981" }} />
              </Box>

              <Box
                sx={{
                  flex: 1,
                  maxWidth: 440,
                  bgcolor: "#1E293B",
                  borderRadius: "6px",
                  px: 1.5,
                  py: 0.45,
                  display: "flex",
                  alignItems: "center",
                  gap: 1,
                  color: "#CBD5E1",
                }}
              >
                <Search size={13} />
                <Typography sx={{ fontSize: "12px", fontWeight: 500 }} noWrap>
                  Search PingMe Workspace…
                </Typography>
              </Box>

              {/* View switcher inside window */}
              <Box sx={{ display: { xs: "none", sm: "flex" }, gap: 0.5 }}>
                {(
                  [
                    { id: "chat", label: "Chat" },
                    { id: "overview", label: "Overview" },
                    { id: "tickets", label: "Tickets" },
                  ] as const
                ).map((tab) => (
                  <Box
                    key={tab.id}
                    onClick={() => setHeroTab(tab.id)}
                    sx={{
                      px: 1.1,
                      py: 0.35,
                      borderRadius: "5px",
                      fontSize: "11px",
                      fontWeight: 700,
                      cursor: "pointer",
                      bgcolor: heroTab === tab.id ? "#FFFFFF" : "#1E293B",
                      color: heroTab === tab.id ? PINGME_DARK : "#CBD5E1",
                      transition: "all 0.15s ease",
                    }}
                  >
                    {tab.label}
                  </Box>
                ))}
              </Box>
            </Box>

            {/* Mobile Tab Bar inside mockup */}
            <Box sx={{ display: { xs: "flex", sm: "none" }, gap: 0.5, px: 1, pb: 1 }}>
              {(
                [
                  { id: "chat", label: "Chat" },
                  { id: "overview", label: "Overview" },
                  { id: "tickets", label: "Tickets" },
                ] as const
              ).map((tab) => (
                <Box
                  key={tab.id}
                  onClick={() => setHeroTab(tab.id)}
                  sx={{
                    flex: 1,
                    textAlign: "center",
                    py: 0.4,
                    borderRadius: "5px",
                    fontSize: "11px",
                    fontWeight: 700,
                    cursor: "pointer",
                    bgcolor: heroTab === tab.id ? "#FFFFFF" : "#1E293B",
                    color: heroTab === tab.id ? PINGME_DARK : "#CBD5E1",
                  }}
                >
                  {tab.label}
                </Box>
              ))}
            </Box>

            {/* Inner Workspace App Shell (OrgRail + OrgLeftNav + Main White Surface) */}
            <Box
              sx={{
                display: "flex",
                minHeight: { xs: 340, sm: 380 },
                borderRadius: "10px",
                overflow: "hidden",
                bgcolor: "#FFFFFF",
              }}
            >
              {/* Rail 1: PingMe Org Rail */}
              <Box
                sx={{
                  width: { xs: 48, sm: 60 },
                  bgcolor: "#090E1A",
                  py: 1.5,
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "space-between",
                  flexShrink: 0,
                }}
              >
                <Box sx={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 1.5 }}>
                  <Box
                    sx={{
                      width: 34,
                      height: 34,
                      borderRadius: "9px",
                      bgcolor: "#FFFFFF",
                      color: PINGME_DARK,
                      fontWeight: 900,
                      fontSize: "15px",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    A
                  </Box>
                  {[
                    { icon: Home, active: heroTab === "overview", onClick: () => setHeroTab("overview") },
                    { icon: MessageCircle, active: heroTab === "chat", onClick: () => setHeroTab("chat") },
                    { icon: Ticket, active: heroTab === "tickets", onClick: () => setHeroTab("tickets") },
                    { icon: Bell, active: false, onClick: () => setHeroTab("chat") },
                  ].map((item, i) => {
                    const Icon = item.icon;
                    return (
                      <Box
                        key={i}
                        onClick={item.onClick}
                        sx={{
                          width: 34,
                          height: 34,
                          borderRadius: "8px",
                          bgcolor: item.active ? "#1E293B" : "transparent",
                          color: item.active ? "#FFFFFF" : "#94A3B8",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          cursor: "pointer",
                        }}
                      >
                        <Icon size={17} />
                      </Box>
                    );
                  })}
                </Box>
                <Box
                  sx={{
                    width: 30,
                    height: 30,
                    borderRadius: "50%",
                    bgcolor: "#1E293B",
                    color: "#FFFFFF",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <Plus size={15} />
                </Box>
              </Box>

              {/* Rail 2: OrgLeftNav (Channels & DMs) */}
              <Box
                sx={{
                  width: 215,
                  bgcolor: "#111827",
                  color: "#E2E8F0",
                  p: 1.75,
                  display: { xs: "none", md: "flex" },
                  flexDirection: "column",
                  gap: 1.75,
                  flexShrink: 0,
                  borderLeft: "1px solid #1E293B",
                }}
              >
                <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                  <Typography sx={{ fontWeight: 800, fontSize: "14.5px", color: "#FFFFFF" }}>
                    Acme Engineering
                  </Typography>
                  <Box sx={{ width: 8, height: 8, borderRadius: "50%", bgcolor: "#10B981" }} />
                </Box>

                <Box>
                  <Typography sx={{ fontSize: "11px", fontWeight: 700, color: "#64748B", mb: 0.75, textTransform: "uppercase" }}>
                    Channels
                  </Typography>
                  {[
                    { name: "announcements", active: false },
                    { name: "product-engineering", active: heroTab === "chat" },
                    { name: "design-system", active: false },
                    { name: "general", active: false },
                  ].map((c) => (
                    <Box
                      key={c.name}
                      onClick={() => setHeroTab("chat")}
                      sx={{
                        display: "flex",
                        alignItems: "center",
                        gap: 1,
                        px: 1.1,
                        py: 0.55,
                        borderRadius: "6px",
                        cursor: "pointer",
                        bgcolor: c.active ? PINGME_ACCENT : "transparent",
                        color: c.active ? "#FFFFFF" : "#CBD5E1",
                        fontSize: "12.5px",
                        fontWeight: c.active ? 700 : 500,
                      }}
                    >
                      <Hash size={13} />
                      <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                        {c.name}
                      </span>
                    </Box>
                  ))}
                </Box>

                <Box>
                  <Typography sx={{ fontSize: "11px", fontWeight: 700, color: "#64748B", mb: 0.75, textTransform: "uppercase" }}>
                    Direct Messages
                  </Typography>
                  {[
                    { name: "Maya Rivera", online: true },
                    { name: "David Chen", online: true },
                    { name: "Liam Patel", online: false },
                  ].map((dm) => (
                    <Box
                      key={dm.name}
                      sx={{
                        display: "flex",
                        alignItems: "center",
                        gap: 1,
                        px: 1.1,
                        py: 0.5,
                        fontSize: "12.5px",
                        color: "#CBD5E1",
                      }}
                    >
                      <Box
                        sx={{
                          width: 8,
                          height: 8,
                          borderRadius: "50%",
                          bgcolor: dm.online ? "#10B981" : "#475569",
                          flexShrink: 0,
                        }}
                      />
                      <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                        {dm.name}
                      </span>
                    </Box>
                  ))}
                </Box>
              </Box>

              {/* Rail 3: Main White Content Area */}
              <Box sx={{ flex: 1, bgcolor: "#FFFFFF", p: { xs: 2, sm: 3 }, display: "flex", flexDirection: "column", justifyContent: "space-between", minWidth: 0 }}>
                <AnimatePresence mode="wait">
                  {heroTab === "chat" && (
                    <motion.div
                      key="hero-chat"
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -8 }}
                      transition={{ duration: 0.22 }}
                      style={{ display: "flex", flexDirection: "column", gap: 14, height: "100%", justifyContent: "space-between" }}
                    >
                      <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", pb: 1.25, borderBottom: `1px solid ${PINGME_BORDER}` }}>
                        <Box>
                          <Typography sx={{ fontWeight: 800, fontSize: "15px", color: PINGME_TEXT }}>
                            # product-engineering
                          </Typography>
                          <Typography sx={{ fontSize: "12px", color: PINGME_MUTED }}>
                            18 members • E2EE enabled
                          </Typography>
                        </Box>
                        <Box sx={{ display: "flex", alignItems: "center", gap: 0.75, px: 1.2, py: 0.4, borderRadius: "6px", bgcolor: "#ECFDF5", color: "#059669", fontSize: "11.5px", fontWeight: 700 }}>
                          <Lock size={12} /> Encrypted
                        </Box>
                      </Box>

                      <Box sx={{ display: "flex", flexDirection: "column", gap: 1.75 }}>
                        <Box sx={{ display: "flex", gap: 1.25, alignItems: "flex-start" }}>
                          <Box sx={{ width: 34, height: 34, borderRadius: "7px", bgcolor: PINGME_ACCENT, color: "#FFFFFF", fontWeight: 800, fontSize: "12px", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                            MR
                          </Box>
                          <Box>
                            <Box sx={{ display: "flex", alignItems: "baseline", gap: 1 }}>
                              <Typography sx={{ fontWeight: 800, fontSize: "13.5px", color: PINGME_TEXT }}>
                                Maya Rivera
                              </Typography>
                              <Typography sx={{ fontSize: "11px", color: "#64748B" }}>
                                10:42 AM
                              </Typography>
                            </Box>
                            <Typography sx={{ fontSize: "13.5px", color: PINGME_TEXT, lineHeight: 1.5, mt: 0.25 }}>
                              SignalR message streaming and Redis Pub/Sub notifications are live — everything feels instantaneous!
                            </Typography>
                          </Box>
                        </Box>

                        <Box sx={{ display: "flex", gap: 1.25, alignItems: "flex-start" }}>
                          <Box sx={{ width: 34, height: 34, borderRadius: "7px", bgcolor: PINGME_DARK, color: "#FFFFFF", fontWeight: 800, fontSize: "12px", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                            DC
                          </Box>
                          <Box sx={{ flex: 1 }}>
                            <Box sx={{ display: "flex", alignItems: "baseline", gap: 1 }}>
                              <Typography sx={{ fontWeight: 800, fontSize: "13.5px", color: PINGME_TEXT }}>
                                David Chen
                              </Typography>
                              <Typography sx={{ fontSize: "11px", color: "#64748B" }}>
                                10:43 AM
                              </Typography>
                              <Box sx={{ display: "inline-flex", alignItems: "center", gap: 0.35, ml: "auto" }}>
                                {deliveryStep === 0 && <Clock size={12} color="#64748B" />}
                                {deliveryStep === 1 && <Check size={13} color="#64748B" />}
                                {deliveryStep === 2 && <CheckCheck size={14} color="#64748B" />}
                                {deliveryStep === 3 && <CheckCheck size={14} color={PINGME_LINK} />}
                                <Typography sx={{ fontSize: "11px", fontWeight: 600, color: deliveryStep === 3 ? PINGME_LINK : "#64748B" }}>
                                  {["Sending", "Sent", "Delivered", "Read"][deliveryStep]}
                                </Typography>
                              </Box>
                            </Box>
                            <Typography sx={{ fontSize: "13.5px", color: PINGME_TEXT, lineHeight: 1.5, mt: 0.25 }}>
                              Awesome! HD WebRTC calling and Excalidraw whiteboards are synced across all members.
                            </Typography>
                          </Box>
                        </Box>
                      </Box>

                      {/* Composer Bar */}
                      <Box sx={{ border: `1px solid ${PINGME_BORDER}`, borderRadius: "8px", px: 1.5, py: 1, display: "flex", alignItems: "center", justifyContent: "space-between", bgcolor: "#F8FAFC" }}>
                        <Typography sx={{ fontSize: "12.5px", color: "#64748B" }}>
                          Message #product-engineering…
                        </Typography>
                        <Box sx={{ display: "flex", alignItems: "center", gap: 1, color: "#64748B" }}>
                          <Mic size={15} />
                          <Video size={15} />
                          <Box sx={{ px: 1, py: 0.35, borderRadius: "5px", bgcolor: "#10B981", color: "#FFFFFF", fontSize: "11px", fontWeight: 700 }}>
                            Send
                          </Box>
                        </Box>
                      </Box>
                    </motion.div>
                  )}

                  {heroTab === "overview" && (
                    <motion.div
                      key="hero-overview"
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -8 }}
                      transition={{ duration: 0.22 }}
                      style={{ display: "flex", flexDirection: "column", gap: 16 }}
                    >
                      <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", pb: 1.25, borderBottom: `1px solid ${PINGME_BORDER}` }}>
                        <Typography sx={{ fontWeight: 800, fontSize: "15.5px", color: PINGME_TEXT }}>
                          Workspace Overview
                        </Typography>
                        <Typography sx={{ fontSize: "12px", color: PINGME_LINK, fontWeight: 700 }}>
                          Acme Engineering
                        </Typography>
                      </Box>

                      <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", sm: "1fr 1fr" }, gap: 1.75 }}>
                        <Box sx={{ p: 2, borderRadius: "10px", border: `1px solid ${PINGME_BORDER}`, bgcolor: "#FFFFFF" }}>
                          <Typography sx={{ fontSize: "12px", fontWeight: 700, color: "#64748B" }}>
                            Active Channels & Presence
                          </Typography>
                          <Typography sx={{ fontSize: "24px", fontWeight: 900, color: PINGME_TEXT, mt: 0.5 }}>
                            18 online
                          </Typography>
                          <Typography sx={{ fontSize: "12px", color: "#059669", fontWeight: 700, mt: 0.5 }}>
                            • Real-time SignalR connected
                          </Typography>
                        </Box>

                        <Box sx={{ p: 2, borderRadius: "10px", border: `1px solid ${PINGME_BORDER}`, bgcolor: "#FFFFFF" }}>
                          <Typography sx={{ fontSize: "12px", fontWeight: 700, color: "#64748B" }}>
                            Security & Encryption
                          </Typography>
                          <Typography sx={{ fontSize: "24px", fontWeight: 900, color: PINGME_TEXT, mt: 0.5 }}>
                            100% E2EE
                          </Typography>
                          <Typography sx={{ fontSize: "12px", color: PINGME_ACCENT, fontWeight: 700, mt: 0.5 }}>
                            • Libsodium device-side keys
                          </Typography>
                        </Box>
                      </Box>

                      <Box sx={{ p: 1.75, borderRadius: "10px", bgcolor: "#F8FAFC", border: `1px solid ${PINGME_BORDER}`, display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 1 }}>
                        <Typography sx={{ fontSize: "13px", fontWeight: 700, color: PINGME_TEXT }}>
                          Quick Launch: Invite members or open a whiteboard
                        </Typography>
                        <Box sx={{ px: 1.4, py: 0.5, borderRadius: "5px", bgcolor: PINGME_DARK, color: "#FFFFFF", fontSize: "11.5px", fontWeight: 700 }}>
                          Invite Code: ACME-2026
                        </Box>
                      </Box>
                    </motion.div>
                  )}

                  {heroTab === "tickets" && (
                    <motion.div
                      key="hero-tickets"
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -8 }}
                      transition={{ duration: 0.22 }}
                      style={{ display: "flex", flexDirection: "column", gap: 12 }}
                    >
                      <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", pb: 1.25, borderBottom: `1px solid ${PINGME_BORDER}` }}>
                        <Typography sx={{ fontWeight: 800, fontSize: "15px", color: PINGME_TEXT }}>
                          Workspace Tickets
                        </Typography>
                        <Box sx={{ px: 1.25, py: 0.45, borderRadius: "5px", bgcolor: PINGME_ACCENT, color: "#FFFFFF", fontSize: "11.5px", fontWeight: 700 }}>
                          + New Ticket
                        </Box>
                      </Box>

                      {[
                        { num: "TKT-104", title: "Deploy SignalR + Redis backplane", status: "In Progress", bg: "#FEF3C7", color: "#B45309" },
                        { num: "TKT-105", title: "Update Excalidraw collaboration flow", status: "Resolved", bg: "#ECFDF5", color: "#059669" },
                        { num: "TKT-106", title: "Review Turn server audio latency", status: "Open", bg: "#EFF6FF", color: "#1D4ED8" },
                      ].map((t) => (
                        <Box
                          key={t.num}
                          sx={{
                            p: 1.4,
                            borderRadius: "8px",
                            border: `1px solid ${PINGME_BORDER}`,
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "space-between",
                            gap: 1.5,
                          }}
                        >
                          <Box sx={{ minWidth: 0 }}>
                            <Typography sx={{ fontSize: "11px", fontWeight: 700, color: "#64748B" }}>
                              {t.num}
                            </Typography>
                            <Typography sx={{ fontSize: "13px", fontWeight: 700, color: PINGME_TEXT }} noWrap>
                              {t.title}
                            </Typography>
                          </Box>
                          <Box sx={{ px: 1.1, py: 0.35, borderRadius: "999px", bgcolor: t.bg, color: t.color, fontSize: "11px", fontWeight: 700, whiteSpace: "nowrap" }}>
                            {t.status}
                          </Box>
                        </Box>
                      ))}
                    </motion.div>
                  )}
                </AnimatePresence>
              </Box>
            </Box>
          </Box>
        </motion.div>
      </Box>

      {/* ═══════════════════════════════════════════════════════════════════════
          4-TAB INTERACTIVE FEATURE SHOWCASE
          ═══════════════════════════════════════════════════════════════════════ */}
      <Box
        id="showcase"
        sx={{
          bgcolor: "#FFFFFF",
          borderTop: `1px solid ${PINGME_BORDER}`,
          mt: { xs: 4, md: 7 },
        }}
      >
        {/* Top 4-Tab Bar */}
        <Box sx={{ borderBottom: `1px solid ${PINGME_BORDER}`, bgcolor: "#FFFFFF" }}>
          <Box
            sx={{
              maxWidth: 1000,
              mx: "auto",
              display: "grid",
              gridTemplateColumns: "repeat(4, 1fr)",
            }}
          >
            {CATEGORY_TABS.map((cat) => {
              const active = activeCat === cat.id;
              return (
                <Box
                  key={cat.id}
                  onClick={() => {
                    setActiveCat(cat.id);
                    setActiveSubIdx(0);
                  }}
                  sx={{
                    textAlign: "center",
                    py: { xs: 1.75, sm: 2.25 },
                    px: 1,
                    cursor: "pointer",
                    borderBottom: active ? `3px solid ${PINGME_ACCENT}` : "3px solid transparent",
                    color: active ? PINGME_TEXT : "#64748B",
                    fontWeight: active ? 800 : 600,
                    fontSize: { xs: "13px", sm: "15px" },
                    transition: "all 0.15s ease",
                    "&:hover": { color: PINGME_TEXT },
                  }}
                >
                  {cat.label}
                </Box>
              );
            })}
          </Box>
        </Box>

        {/* Tab Content Section */}
        <Box sx={{ maxWidth: 1180, mx: "auto", px: { xs: 2, sm: 4 }, py: { xs: 5, md: 8 } }}>
          <AnimatePresence mode="wait">
            <motion.div
              key={currentCat.id}
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -12 }}
              transition={{ duration: 0.25 }}
            >
              {/* Centered Headline & Subheadline */}
              <Box sx={{ textAlign: "center", maxWidth: 720, mx: "auto", mb: { xs: 4, md: 6 } }}>
                <Typography
                  component="h2"
                  sx={{
                    fontWeight: 900,
                    fontSize: { xs: "1.75rem", sm: "2.4rem", md: "2.75rem" },
                    color: PINGME_TEXT,
                    letterSpacing: "-0.03em",
                    lineHeight: 1.12,
                    mb: 1.5,
                  }}
                >
                  {currentCat.headline}
                </Typography>
                <Typography sx={{ fontSize: { xs: "14.5px", sm: "16.5px" }, color: PINGME_MUTED, lineHeight: 1.6 }}>
                  {currentCat.subheadline}
                </Typography>
              </Box>

              {/* Left Accordion List + Right Slate-Framed Window Mockup */}
              <Box
                sx={{
                  display: "grid",
                  gridTemplateColumns: { xs: "1fr", lg: "0.9fr 1.1fr" },
                  gap: { xs: 4, lg: 6 },
                  alignItems: "center",
                }}
              >
                {/* Left Vertical Highlighted List */}
                <Box sx={{ display: "flex", flexDirection: "column", gap: 2.5 }}>
                  {currentCat.items.map((item, idx) => {
                    const isActive = idx === activeSubIdx;
                    return (
                      <Box
                        key={item.id}
                        onClick={() => setActiveSubIdx(idx)}
                        sx={{
                          pl: 2.5,
                          py: 0.5,
                          borderLeft: isActive ? `3px solid ${PINGME_ACCENT}` : "3px solid transparent",
                          cursor: "pointer",
                          transition: "all 0.18s ease",
                        }}
                      >
                        <Typography
                          sx={{
                            fontWeight: 800,
                            fontSize: { xs: "16px", sm: "18px" },
                            color: isActive ? PINGME_ACCENT : PINGME_TEXT,
                            mb: isActive ? 0.75 : 0,
                          }}
                        >
                          {item.title}
                        </Typography>
                        {isActive && (
                          <motion.div
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: "auto" }}
                            transition={{ duration: 0.2 }}
                          >
                            <Typography sx={{ fontSize: "14.5px", color: PINGME_MUTED, lineHeight: 1.6, mb: 1 }}>
                              {item.desc}
                            </Typography>
                            <Box
                              onClick={(e) => {
                                e.stopPropagation();
                                onGetStarted();
                              }}
                              sx={{
                                display: "inline-flex",
                                alignItems: "center",
                                gap: 0.6,
                                color: PINGME_LINK,
                                fontWeight: 700,
                                fontSize: "14px",
                                "&:hover": { textDecoration: "underline" },
                              }}
                            >
                              <span>{item.linkLabel}</span>
                              <ArrowRight size={14} />
                            </Box>
                          </motion.div>
                        )}
                      </Box>
                    );
                  })}
                </Box>

                {/* Right Slate Framed Preview */}
                <Box
                  sx={{
                    bgcolor: PINGME_DARK,
                    borderRadius: "14px",
                    p: { xs: "8px", sm: "10px" },
                    boxShadow: "0 20px 45px -12px rgba(15,23,42,0.22)",
                  }}
                >
                  <Box
                    sx={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      px: 1.25,
                      pb: 1,
                    }}
                  >
                    <Box sx={{ display: "flex", gap: 0.65 }}>
                      <Box sx={{ width: 9, height: 9, borderRadius: "50%", bgcolor: "#EF4444" }} />
                      <Box sx={{ width: 9, height: 9, borderRadius: "50%", bgcolor: "#F59E0B" }} />
                      <Box sx={{ width: 9, height: 9, borderRadius: "50%", bgcolor: "#10B981" }} />
                    </Box>
                    <Typography sx={{ fontSize: "11px", color: "#94A3B8", fontWeight: 600 }}>
                      #{currentItem.channel}
                    </Typography>
                  </Box>

                  <Box sx={{ display: "flex", borderRadius: "8px", overflow: "hidden", bgcolor: "#FFFFFF", minHeight: 280 }}>
                    {/* Mini Sidebar */}
                    <Box
                      sx={{
                        width: 175,
                        bgcolor: "#111827",
                        p: 1.5,
                        color: "#FFFFFF",
                        display: { xs: "none", sm: "flex" },
                        flexDirection: "column",
                        gap: 1.25,
                        flexShrink: 0,
                      }}
                    >
                      <Typography sx={{ fontWeight: 800, fontSize: "13px" }}>
                        PingMe HQ
                      </Typography>
                      {["Unreads", "Threads", "Tickets"].map((nav) => (
                        <Typography key={nav} sx={{ fontSize: "12px", color: "#94A3B8" }}>
                          {nav}
                        </Typography>
                      ))}
                      <Box sx={{ pt: 0.5 }}>
                        <Typography sx={{ fontSize: "10.5px", color: "#64748B", fontWeight: 700, mb: 0.5 }}>
                          ACTIVE CHANNEL
                        </Typography>
                        <Box sx={{ px: 1, py: 0.5, borderRadius: "5px", bgcolor: PINGME_ACCENT, fontSize: "12px", fontWeight: 700 }}>
                          # {currentItem.channel}
                        </Box>
                      </Box>
                    </Box>

                    {/* White Interactive Channel Area */}
                    <Box sx={{ flex: 1, p: { xs: 2, sm: 2.5 }, display: "flex", flexDirection: "column", justifyContent: "space-between", gap: 2 }}>
                      <Box sx={{ borderBottom: `1px solid ${PINGME_BORDER}`, pb: 1, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                        <Typography sx={{ fontWeight: 800, fontSize: "14px", color: PINGME_TEXT }}>
                          # {currentItem.channel}
                        </Typography>
                        <Box sx={{ fontSize: "11px", fontWeight: 700, color: "#059669", bgcolor: "#ECFDF5", px: 1, py: 0.3, borderRadius: "5px" }}>
                          Connected
                        </Box>
                      </Box>

                      <Box sx={{ display: "flex", flexDirection: "column", gap: 1.5 }}>
                        <Box sx={{ display: "flex", gap: 1.25 }}>
                          <Box sx={{ width: 32, height: 32, borderRadius: "6px", bgcolor: PINGME_ACCENT, color: "#FFFFFF", fontWeight: 800, fontSize: "12px", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                            FH
                          </Box>
                          <Box>
                            <Typography sx={{ fontWeight: 800, fontSize: "13px", color: PINGME_TEXT }}>
                              Faisal Hasan
                            </Typography>
                            <Typography sx={{ fontSize: "13px", color: PINGME_MUTED, lineHeight: 1.45 }}>
                              {currentItem.title} {currentItem.desc}
                            </Typography>
                          </Box>
                        </Box>

                        <Box sx={{ display: "flex", gap: 1.25 }}>
                          <Box sx={{ width: 32, height: 32, borderRadius: "6px", bgcolor: "#059669", color: "#FFFFFF", fontWeight: 800, fontSize: "12px", display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                            KS
                          </Box>
                          <Box>
                            <Typography sx={{ fontWeight: 800, fontSize: "13px", color: PINGME_TEXT }}>
                              Kriti Sanyal
                            </Typography>
                            <Typography sx={{ fontSize: "13px", color: PINGME_MUTED, lineHeight: 1.45 }}>
                              Everything is verified and synced live in PingMe!
                            </Typography>
                          </Box>
                        </Box>
                      </Box>

                      <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", bgcolor: "#F8FAFC", border: `1px solid ${PINGME_BORDER}`, borderRadius: "6px", px: 1.5, py: 0.85 }}>
                        <Typography sx={{ fontSize: "12px", color: "#64748B" }}>
                          Reply in #{currentItem.channel}…
                        </Typography>
                        <Box sx={{ display: "flex", gap: 1, color: "#64748B" }}>
                          <PhoneCall size={14} />
                          <MonitorUp size={14} />
                          <FileText size={14} />
                        </Box>
                      </Box>
                    </Box>
                  </Box>
                </Box>
              </Box>
            </motion.div>
          </AnimatePresence>
        </Box>
      </Box>

      {/* ═══════════════════════════════════════════════════════════════════════
          ALL FEATURES GRID
          ═══════════════════════════════════════════════════════════════════════ */}
      <Box
        id="all-features"
        sx={{
          bgcolor: "#F8FAFC",
          borderTop: `1px solid ${PINGME_BORDER}`,
          borderBottom: `1px solid ${PINGME_BORDER}`,
          py: { xs: 6, md: 9 },
        }}
      >
        <Box sx={{ maxWidth: 1180, mx: "auto", px: { xs: 2, sm: 4 } }}>
          <Box sx={{ textAlign: "center", maxWidth: 640, mx: "auto", mb: { xs: 4, md: 6 } }}>
            <Typography sx={{ fontSize: "12px", fontWeight: 800, letterSpacing: "0.08em", color: PINGME_ACCENT, textTransform: "uppercase", mb: 1 }}>
              Complete Platform
            </Typography>
            <Typography
              component="h2"
              sx={{
                fontWeight: 900,
                fontSize: { xs: "1.65rem", sm: "2.2rem", md: "2.5rem" },
                color: PINGME_TEXT,
                letterSpacing: "-0.03em",
                lineHeight: 1.15,
                mb: 1.25,
              }}
            >
              Everything your workspace needs out of the box
            </Typography>
            <Typography sx={{ fontSize: { xs: "14.5px", sm: "15.5px" }, color: PINGME_MUTED, lineHeight: 1.6 }}>
              Messaging, calling, ticketing, whiteboards, and encryption unified cleanly.
            </Typography>
          </Box>

          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: { xs: "1fr", sm: "repeat(2, 1fr)", lg: "repeat(3, 1fr)" },
              gap: 2.5,
            }}
          >
            {FEATURE_CARDS.map((f, idx) => {
              const Icon = f.icon;
              return (
                <motion.div
                  key={f.title}
                  initial="hidden"
                  whileInView="visible"
                  viewport={{ once: true, amount: 0.15 }}
                  custom={idx * 0.05}
                  variants={fadeUp}
                  whileHover={{ y: -4 }}
                >
                  <Box
                    sx={{
                      height: "100%",
                      p: { xs: 2.5, sm: 3 },
                      bgcolor: "#FFFFFF",
                      border: `1px solid ${PINGME_BORDER}`,
                      borderRadius: "10px",
                      display: "flex",
                      flexDirection: "column",
                      gap: 1.5,
                    }}
                  >
                    <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                      <Box
                        sx={{
                          width: 40,
                          height: 40,
                          borderRadius: "8px",
                          bgcolor: "#EFF6FF",
                          border: "1px solid #BFDBFE",
                          color: PINGME_ACCENT,
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                        }}
                      >
                        <Icon size={20} />
                      </Box>
                      <Typography sx={{ fontSize: "11px", fontWeight: 700, color: PINGME_ACCENT, bgcolor: "#EFF6FF", px: 1.1, py: 0.35, borderRadius: "4px" }}>
                        {f.tag}
                      </Typography>
                    </Box>
                    <Typography sx={{ fontWeight: 800, fontSize: "16px", color: PINGME_TEXT }}>
                      {f.title}
                    </Typography>
                    <Typography sx={{ fontSize: "14px", color: PINGME_MUTED, lineHeight: 1.6 }}>
                      {f.desc}
                    </Typography>
                  </Box>
                </motion.div>
              );
            })}
          </Box>
        </Box>
      </Box>

      {/* ═══════════════════════════════════════════════════════════════════════
          3-STEP WORKFLOW
          ═══════════════════════════════════════════════════════════════════════ */}
      <Box
        id="workflow"
        sx={{
          maxWidth: 1180,
          mx: "auto",
          px: { xs: 2, sm: 4 },
          py: { xs: 6, md: 9 },
        }}
      >
        <Box sx={{ textAlign: "center", maxWidth: 620, mx: "auto", mb: { xs: 4, md: 5 } }}>
          <Typography sx={{ fontWeight: 900, fontSize: { xs: "1.65rem", sm: "2.15rem" }, color: PINGME_TEXT, letterSpacing: "-0.025em", mb: 1 }}>
            Ready in minutes
          </Typography>
          <Typography sx={{ fontSize: { xs: "14.5px", sm: "15.5px" }, color: PINGME_MUTED }}>
            Existing teammates jump straight in. New teams set up in seconds.
          </Typography>
        </Box>

        <Box sx={{ display: "grid", gridTemplateColumns: { xs: "1fr", md: "repeat(3, 1fr)" }, gap: 2.5 }}>
          {[
            {
              step: "01",
              title: "Click Get Started to Sign In",
              desc: "Sign in with Email or Google SSO, or switch to Create Account if you're new to PingMe.",
              icon: Users,
            },
            {
              step: "02",
              title: "Join or Create a Workspace",
              desc: "Returning members enter their workspace immediately. New users enter an invite code or create an org.",
              icon: Layers,
            },
            {
              step: "03",
              title: "Chat, Call & Ship Together",
              desc: "Collaborate across encrypted channels, HD video calls, Excalidraw boards, and support tickets.",
              icon: Zap,
            },
          ].map((s, idx) => {
            const Icon = s.icon;
            return (
              <motion.div
                key={s.step}
                initial="hidden"
                whileInView="visible"
                viewport={{ once: true, amount: 0.15 }}
                custom={idx * 0.08}
                variants={fadeUp}
              >
                <Box
                  sx={{
                    height: "100%",
                    p: 3,
                    borderRadius: "10px",
                    bgcolor: "#FFFFFF",
                    border: `1px solid ${PINGME_BORDER}`,
                  }}
                >
                  <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 2 }}>
                    <Typography sx={{ fontWeight: 900, fontSize: "22px", color: PINGME_ACCENT }}>
                      {s.step}
                    </Typography>
                    <Box sx={{ color: PINGME_ACCENT }}>
                      <Icon size={20} />
                    </Box>
                  </Box>
                  <Typography sx={{ fontWeight: 800, fontSize: "16px", color: PINGME_TEXT, mb: 0.75 }}>
                    {s.title}
                  </Typography>
                  <Typography sx={{ fontSize: "14px", color: PINGME_MUTED, lineHeight: 1.6 }}>
                    {s.desc}
                  </Typography>
                </Box>
              </motion.div>
            );
          })}
        </Box>
      </Box>

      {/* ═══════════════════════════════════════════════════════════════════════
          SOLID NAVY CTA BAND + WHITE FOOTER
          ═══════════════════════════════════════════════════════════════════════ */}
      <Box
        sx={{
          bgcolor: PINGME_DARK,
          color: "#FFFFFF",
          py: { xs: 6, md: 8 },
          px: { xs: 2, sm: 4 },
          textAlign: "center",
        }}
      >
        <Box sx={{ maxWidth: 740, mx: "auto" }}>
          <Typography
            sx={{
              fontWeight: 900,
              fontSize: { xs: "1.8rem", sm: "2.5rem" },
              letterSpacing: "-0.03em",
              lineHeight: 1.15,
              mb: 2.5,
            }}
          >
            See all you can accomplish in PingMe
          </Typography>
          <Box sx={{ display: "flex", flexDirection: { xs: "column", sm: "row" }, justifyContent: "center", gap: 1.5 }}>
            <Button
              variant="contained"
              onClick={onGetStarted}
              sx={{
                bgcolor: "#FFFFFF",
                color: PINGME_DARK,
                fontWeight: 800,
                fontSize: "13.5px",
                letterSpacing: "0.05em",
                px: 3.75,
                py: 1.5,
                borderRadius: "6px",
                boxShadow: "none",
                "&:hover": { bgcolor: "#F1F5F9", boxShadow: "none" },
              }}
            >
              GET STARTED
            </Button>
            <Button
              variant="outlined"
              onClick={onSignIn}
              sx={{
                color: "#FFFFFF",
                borderColor: "#475569",
                fontWeight: 800,
                fontSize: "13.5px",
                letterSpacing: "0.05em",
                px: 3.5,
                py: 1.5,
                borderRadius: "6px",
                "&:hover": { borderColor: "#FFFFFF", bgcolor: "#1E293B" },
              }}
            >
              SIGN IN
            </Button>
          </Box>
        </Box>
      </Box>

      <Box
        component="footer"
        sx={{
          bgcolor: "#FFFFFF",
          borderTop: `1px solid ${PINGME_BORDER}`,
          py: 3,
          px: { xs: 2, sm: 4 },
        }}
      >
        <Box
          sx={{
            maxWidth: 1240,
            mx: "auto",
            display: "flex",
            flexDirection: { xs: "column", sm: "row" },
            justifyContent: "space-between",
            alignItems: { xs: "flex-start", sm: "center" },
            gap: 1,
          }}
        >
          <Typography sx={{ fontSize: "12.5px", color: "#64748B" }}>
            © {new Date().getFullYear()} PingMe • Encrypted Real-Time Team Collaboration
          </Typography>
          <Typography sx={{ fontSize: "12.5px", color: "#64748B" }}>
            Where conversations feel instant.
          </Typography>
        </Box>
      </Box>
    </Box>
  );
}
