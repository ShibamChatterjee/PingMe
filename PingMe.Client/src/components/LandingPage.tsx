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
  Layers,
  Lock,
  MessageSquare,
  Mic,
  MonitorUp,
  Palette,
  PenTool,
  PhoneCall,
  Radio,
  Shield,
  ShieldCheck,
  Sparkles,
  Ticket,
  Users,
  Video,
  Zap,
} from "lucide-react";

interface LandingPageProps {
  onGetStarted: () => void;
  onSignIn: () => void;
}

type PreviewTab = "chat" | "calls" | "workspace" | "security";

const FEATURES = [
  {
    icon: Zap,
    accentBg: "#EFF6FF",
    accentBorder: "#BFDBFE",
    accentText: "#2563EB",
    badge: "SignalR + Redis",
    title: "Real-Time Messaging & Presence",
    desc: "Sub-second WebSocket delivery with live typing indicators, online status dots, unread counters, and real-time read receipts.",
  },
  {
    icon: ShieldCheck,
    accentBg: "#ECFDF5",
    accentBorder: "#A7F3D0",
    accentText: "#059669",
    badge: "Libsodium E2EE",
    title: "End-to-End Encrypted Chats",
    desc: "Identity keys are derived directly on your device so private messages and channel threads remain readable only by participants.",
  },
  {
    icon: Video,
    accentBg: "#F5F3FF",
    accentBorder: "#DDD6FE",
    accentText: "#6D28D9",
    badge: "WebRTC + TURN",
    title: "HD Audio, Video & Screen Share",
    desc: "Launch instant 1-on-1 voice or video calls with one-click screen sharing, call state overlays, and automatic in-chat call logs.",
  },
  {
    icon: Layers,
    accentBg: "#FFFBEB",
    accentBorder: "#FDE68A",
    accentText: "#D97706",
    badge: "Multi-Tenant",
    title: "Workspaces, Channels & RBAC",
    desc: "Switch between organizations from one sleek rail. Organize public or private channels, invite teammates via code, and manage roles.",
  },
  {
    icon: Ticket,
    accentBg: "#FDF2F8",
    accentBorder: "#FBCFE8",
    accentText: "#DB2777",
    badge: "Issue Tracking",
    title: "Built-In Support Ticketing",
    desc: "Toggle a full ticket workflow inside any workspace — track priorities, statuses, comments, and file attachments alongside chat.",
  },
  {
    icon: PenTool,
    accentBg: "#ECFEFF",
    accentBorder: "#A5F3FC",
    accentText: "#0891B2",
    badge: "Excalidraw + Files",
    title: "Whiteboards, Files & Rich Media",
    desc: "Sketch ideas on collaborative Excalidraw canvases, upload files up to 25 MB, and react with rich formatting, emojis, and GIFs.",
  },
];

const WORKFLOW_STEPS = [
  {
    step: "01",
    title: "Sign In or Sign Up",
    desc: "Authenticate with Email or Google SSO in seconds. Client-side encryption keys are initialized automatically.",
    icon: Sparkles,
  },
  {
    step: "02",
    title: "Create or Join a Workspace",
    desc: "Returning members enter their active workspace immediately. New users can create an organization or join with an invite code.",
    icon: Users,
  },
  {
    step: "03",
    title: "Collaborate Instantly",
    desc: "Message in real time, start HD video calls, manage support tickets, and sketch on shared whiteboards in one unified space.",
    icon: MessageSquare,
  },
];

const fadeUp = {
  hidden: { opacity: 0, y: 20 },
  visible: (delay = 0) => ({
    opacity: 1,
    y: 0,
    transition: { duration: 0.5, delay, ease: [0.16, 1, 0.3, 1] as const },
  }),
};

export function LandingPage({ onGetStarted, onSignIn }: LandingPageProps) {
  const [activePreview, setActivePreview] = useState<PreviewTab>("chat");
  const [deliveryStep, setDeliveryStep] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setDeliveryStep((prev) => (prev + 1) % 4);
    }, 2100);
    return () => clearInterval(timer);
  }, []);

  const scrollToSection = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  return (
    <Box
      sx={{
        height: "100dvh",
        width: "100%",
        overflowY: "auto",
        overflowX: "hidden",
        bgcolor: "#FFFFFF",
        color: "#0F172A",
        position: "relative",
        scrollBehavior: "smooth",
      }}
    >
      {/* ═══════════════════════════════════════════════════════════════════════
          STICKY TOP NAVIGATION (WHITE EXECUTIVE BAR)
          ═══════════════════════════════════════════════════════════════════════ */}
      <Box
        component="header"
        sx={{
          position: "sticky",
          top: 0,
          zIndex: 30,
          bgcolor: "rgba(255, 255, 255, 0.94)",
          backdropFilter: "blur(10px)",
          borderBottom: "1px solid #E2E8F0",
        }}
      >
        <Box
          sx={{
            maxWidth: 1200,
            mx: "auto",
            px: { xs: 2, sm: 4 },
            height: { xs: 62, sm: 68 },
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 1.5,
          }}
        >
          {/* Logo */}
          <Box sx={{ display: "flex", alignItems: "center", gap: 1.25, flexShrink: 0 }}>
            <Box
              sx={{
                width: { xs: 32, sm: 36 },
                height: { xs: 32, sm: 36 },
                borderRadius: "9px",
                bgcolor: "#0F172A",
                color: "#FFFFFF",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontWeight: 900,
                fontSize: { xs: "16px", sm: "18px" },
              }}
            >
              P
            </Box>
            <Typography
              sx={{
                fontWeight: 800,
                fontSize: { xs: "16.5px", sm: "18px" },
                letterSpacing: "-0.02em",
                color: "#0F172A",
              }}
            >
              PingMe
            </Typography>
            <Box
              sx={{
                display: { xs: "none", sm: "inline-flex" },
                px: 1,
                py: 0.25,
                borderRadius: "6px",
                bgcolor: "#F1F5F9",
                border: "1px solid #E2E8F0",
                color: "#475569",
                fontSize: "10px",
                fontWeight: 700,
                letterSpacing: "0.08em",
              }}
            >
              WORKSPACE
            </Box>
          </Box>

          {/* Desktop Navigation Links */}
          <Box sx={{ display: { xs: "none", md: "flex" }, alignItems: "center", gap: 3.5 }}>
            {[
              { label: "Preview", id: "preview" },
              { label: "Features", id: "features" },
              { label: "Security", id: "security" },
              { label: "Workflow", id: "workflow" },
            ].map((item) => (
              <Typography
                key={item.id}
                onClick={() => scrollToSection(item.id)}
                sx={{
                  fontSize: "13.5px",
                  fontWeight: 600,
                  color: "#475569",
                  cursor: "pointer",
                  transition: "color 0.15s ease",
                  "&:hover": { color: "#0F172A" },
                }}
              >
                {item.label}
              </Typography>
            ))}
          </Box>

          {/* Auth Actions */}
          <Box sx={{ display: "flex", alignItems: "center", gap: { xs: 0.75, sm: 1.25 }, flexShrink: 0 }}>
            <Button
              variant="text"
              onClick={onSignIn}
              sx={{
                color: "#334155",
                fontWeight: 600,
                fontSize: { xs: "13px", sm: "13.5px" },
                textTransform: "none",
                px: { xs: 1.25, sm: 2 },
                minWidth: "auto",
                borderRadius: "8px",
                "&:hover": { bgcolor: "#F1F5F9", color: "#0F172A" },
              }}
            >
              Sign In
            </Button>
            <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
              <Button
                variant="contained"
                onClick={onGetStarted}
                endIcon={<ArrowRight size={15} />}
                sx={{
                  bgcolor: "#0F172A",
                  color: "#FFFFFF",
                  fontWeight: 700,
                  fontSize: { xs: "13px", sm: "13.5px" },
                  textTransform: "none",
                  px: { xs: 1.75, sm: 2.25 },
                  py: { xs: 0.75, sm: 0.9 },
                  borderRadius: "9px",
                  boxShadow: "none",
                  whiteSpace: "nowrap",
                  "&:hover": { bgcolor: "#1E293B", boxShadow: "0 4px 12px rgba(15,23,42,0.18)" },
                }}
              >
                Get Started
              </Button>
            </motion.div>
          </Box>
        </Box>
      </Box>

      {/* ═══════════════════════════════════════════════════════════════════════
          HERO SECTION
          ═══════════════════════════════════════════════════════════════════════ */}
      <Box
        id="preview"
        sx={{
          maxWidth: 1200,
          mx: "auto",
          px: { xs: 2, sm: 4 },
          pt: { xs: 4.5, sm: 7, md: 9 },
          pb: { xs: 6, md: 10 },
        }}
      >
        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: { xs: "1fr", lg: "1.05fr 0.95fr" },
            gap: { xs: 4.5, lg: 6 },
            alignItems: "center",
          }}
        >
          {/* Left Hero Copy */}
          <Box>
            <motion.div initial="hidden" animate="visible" custom={0} variants={fadeUp}>
              <Box
                sx={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 1,
                  px: 1.5,
                  py: 0.6,
                  borderRadius: "999px",
                  bgcolor: "#F8FAFC",
                  border: "1px solid #E2E8F0",
                  mb: { xs: 2.25, sm: 3 },
                }}
              >
                <motion.span
                  animate={{ scale: [1, 1.3, 1], opacity: [1, 0.55, 1] }}
                  transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
                  style={{
                    width: 8,
                    height: 8,
                    borderRadius: "50%",
                    backgroundColor: "#10B981",
                    display: "inline-block",
                    flexShrink: 0,
                  }}
                />
                <Typography
                  sx={{
                    fontSize: { xs: "11.5px", sm: "12px" },
                    fontWeight: 700,
                    color: "#334155",
                  }}
                >
                  End-to-End Encrypted • Real-Time SignalR & WebRTC
                </Typography>
              </Box>
            </motion.div>

            <motion.div initial="hidden" animate="visible" custom={0.08} variants={fadeUp}>
              <Typography
                component="h1"
                sx={{
                  fontWeight: 900,
                  letterSpacing: "-0.035em",
                  lineHeight: 1.08,
                  fontSize: { xs: "2.15rem", sm: "3rem", md: "3.55rem" },
                  color: "#0F172A",
                  mb: 2,
                }}
              >
                Where conversations feel instant.
              </Typography>
            </motion.div>

            <motion.div initial="hidden" animate="visible" custom={0.16} variants={fadeUp}>
              <Typography
                sx={{
                  color: "#475569",
                  fontSize: { xs: "15px", sm: "16.5px" },
                  lineHeight: 1.65,
                  maxWidth: 560,
                  mb: 3.5,
                }}
              >
                Real-time messaging, live presence, HD audio & video calls, collaborative
                whiteboards, and support ticketing — built into one clean, private workspace for modern teams.
              </Typography>
            </motion.div>

            <motion.div initial="hidden" animate="visible" custom={0.24} variants={fadeUp}>
              <Box
                sx={{
                  display: "flex",
                  flexDirection: { xs: "column", sm: "row" },
                  gap: 1.5,
                  mb: 4,
                }}
              >
                <motion.div
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  style={{ display: "flex" }}
                >
                  <Button
                    variant="contained"
                    size="large"
                    fullWidth
                    onClick={onGetStarted}
                    endIcon={<ArrowRight size={17} />}
                    sx={{
                      bgcolor: "#2563EB",
                      color: "#FFFFFF",
                      fontWeight: 700,
                      fontSize: "15px",
                      textTransform: "none",
                      px: { xs: 3, sm: 3.5 },
                      py: 1.4,
                      borderRadius: "10px",
                      boxShadow: "0 8px 20px -6px rgba(37,99,235,0.4)",
                      "&:hover": { bgcolor: "#1D4ED8" },
                    }}
                  >
                    Get Started
                  </Button>
                </motion.div>

                <Button
                  variant="outlined"
                  size="large"
                  onClick={() => scrollToSection("features")}
                  sx={{
                    color: "#0F172A",
                    borderColor: "#CBD5E1",
                    bgcolor: "#FFFFFF",
                    fontWeight: 700,
                    fontSize: "15px",
                    textTransform: "none",
                    px: { xs: 3, sm: 3 },
                    py: 1.4,
                    borderRadius: "10px",
                    "&:hover": {
                      borderColor: "#94A3B8",
                      bgcolor: "#F8FAFC",
                    },
                  }}
                >
                  Explore Features
                </Button>
              </Box>
            </motion.div>

            {/* Quick Capability Strip */}
            <motion.div initial="hidden" animate="visible" custom={0.32} variants={fadeUp}>
              <Box
                sx={{
                  display: "grid",
                  gridTemplateColumns: { xs: "repeat(2, 1fr)", sm: "repeat(4, 1fr)" },
                  gap: { xs: 2, sm: 1.5 },
                  pt: 3,
                  borderTop: "1px solid #E2E8F0",
                }}
              >
                {[
                  { label: "SignalR Sockets", sub: "Zero-lag sync" },
                  { label: "Libsodium E2EE", sub: "Device-side keys" },
                  { label: "WebRTC Calls", sub: "Audio, Video, Screen" },
                  { label: "Multi-Org", sub: "Roles & Tickets" },
                ].map((stat) => (
                  <Box key={stat.label}>
                    <Typography sx={{ fontSize: "13px", fontWeight: 700, color: "#0F172A" }}>
                      {stat.label}
                    </Typography>
                    <Typography sx={{ fontSize: "12px", color: "#64748B" }}>
                      {stat.sub}
                    </Typography>
                  </Box>
                ))}
              </Box>
            </motion.div>
          </Box>

          {/* Right Interactive Product Showcase (Clean White Card) */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, delay: 0.12, ease: [0.16, 1, 0.3, 1] }}
          >
            <Box
              sx={{
                bgcolor: "#FFFFFF",
                borderRadius: "18px",
                border: "1px solid #E2E8F0",
                boxShadow: "0 20px 50px -15px rgba(15,23,42,0.1)",
                overflow: "hidden",
              }}
            >
              {/* Window Top Bar + Interactive Mode Switcher */}
              <Box
                sx={{
                  px: { xs: 1.75, sm: 2.25 },
                  py: 1.4,
                  bgcolor: "#F8FAFC",
                  borderBottom: "1px solid #E2E8F0",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  flexWrap: "wrap",
                  gap: 1,
                }}
              >
                <Box sx={{ display: { xs: "none", sm: "flex" }, alignItems: "center", gap: 0.75 }}>
                  <Box sx={{ width: 10, height: 10, borderRadius: "50%", bgcolor: "#CBD5E1" }} />
                  <Box sx={{ width: 10, height: 10, borderRadius: "50%", bgcolor: "#CBD5E1" }} />
                  <Box sx={{ width: 10, height: 10, borderRadius: "50%", bgcolor: "#CBD5E1" }} />
                </Box>

                <Box
                  sx={{
                    display: "flex",
                    gap: 0.4,
                    bgcolor: "#E2E8F0",
                    p: 0.4,
                    borderRadius: "9px",
                    width: { xs: "100%", sm: "auto" },
                    justifyContent: "space-between",
                  }}
                >
                  {(
                    [
                      { id: "chat", label: "Chat" },
                      { id: "calls", label: "Calls" },
                      { id: "workspace", label: "Tickets" },
                      { id: "security", label: "E2EE" },
                    ] as const
                  ).map((t) => (
                    <Box
                      key={t.id}
                      onClick={() => setActivePreview(t.id)}
                      sx={{
                        flex: { xs: 1, sm: "none" },
                        textAlign: "center",
                        px: { xs: 1, sm: 1.4 },
                        py: 0.5,
                        borderRadius: "7px",
                        fontSize: "12px",
                        fontWeight: 700,
                        cursor: "pointer",
                        bgcolor: activePreview === t.id ? "#FFFFFF" : "transparent",
                        color: activePreview === t.id ? "#0F172A" : "#475569",
                        boxShadow: activePreview === t.id ? "0 1px 3px rgba(15,23,42,0.08)" : "none",
                        transition: "all 0.18s ease",
                        "&:hover": { color: "#0F172A" },
                      }}
                    >
                      {t.label}
                    </Box>
                  ))}
                </Box>
              </Box>

              {/* Animated Preview Body */}
              <Box
                sx={{
                  p: { xs: 2, sm: 2.5 },
                  minHeight: { xs: 340, sm: 365 },
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "space-between",
                }}
              >
                <AnimatePresence mode="wait">
                  {activePreview === "chat" && (
                    <motion.div
                      key="chat"
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -8 }}
                      transition={{ duration: 0.22 }}
                      style={{ display: "flex", flexDirection: "column", gap: 16 }}
                    >
                      {/* Channel header */}
                      <Box
                        sx={{
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "space-between",
                          pb: 1.5,
                          borderBottom: "1px solid #F1F5F9",
                        }}
                      >
                        <Box sx={{ display: "flex", alignItems: "center", gap: 1.25 }}>
                          <Box
                            sx={{
                              width: 30,
                              height: 30,
                              borderRadius: "8px",
                              bgcolor: "#EFF6FF",
                              border: "1px solid #DBEAFE",
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "center",
                              color: "#2563EB",
                            }}
                          >
                            <Hash size={15} />
                          </Box>
                          <Box>
                            <Typography sx={{ fontWeight: 700, fontSize: "13.5px", color: "#0F172A" }}>
                              product-engineering
                            </Typography>
                            <Typography sx={{ fontSize: "11.5px", color: "#059669", fontWeight: 600 }}>
                              18 online • E2EE active
                            </Typography>
                          </Box>
                        </Box>
                        <Box
                          sx={{
                            px: 1,
                            py: 0.35,
                            borderRadius: "6px",
                            bgcolor: "#ECFDF5",
                            border: "1px solid #A7F3D0",
                            color: "#059669",
                            fontSize: "11px",
                            fontWeight: 700,
                          }}
                        >
                          Live Sync
                        </Box>
                      </Box>

                      {/* Incoming message */}
                      <motion.div
                        initial={{ opacity: 0, x: -10 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: 0.08 }}
                        style={{ display: "flex", gap: 12, alignItems: "flex-start" }}
                      >
                        <Box sx={{ position: "relative", flexShrink: 0 }}>
                          <Box
                            sx={{
                              width: 34,
                              height: 34,
                              borderRadius: "50%",
                              bgcolor: "#0F172A",
                              color: "#FFFFFF",
                              fontSize: "12px",
                              fontWeight: 700,
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "center",
                            }}
                          >
                            MR
                          </Box>
                          <Box
                            sx={{
                              position: "absolute",
                              bottom: -1,
                              right: -1,
                              width: 10,
                              height: 10,
                              borderRadius: "50%",
                              bgcolor: "#10B981",
                              border: "2px solid #FFFFFF",
                            }}
                          />
                        </Box>
                        <Box sx={{ flex: 1 }}>
                          <Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: 0.4 }}>
                            <Typography sx={{ fontWeight: 700, fontSize: "12.5px", color: "#0F172A" }}>
                              Maya Rivera
                            </Typography>
                            <Typography sx={{ fontSize: "11px", color: "#64748B" }}>10:42 AM</Typography>
                          </Box>
                          <Box
                            sx={{
                              p: 1.4,
                              bgcolor: "#F8FAFC",
                              border: "1px solid #E2E8F0",
                              borderRadius: "4px 12px 12px 12px",
                              color: "#1E293B",
                              fontSize: "13px",
                              lineHeight: 1.5,
                            }}
                          >
                            SignalR WebSockets and Redis Pub/Sub are running smoothly. Messages arrive instantaneously!
                          </Box>
                        </Box>
                      </motion.div>

                      {/* Outgoing message with live animated delivery ticks */}
                      <motion.div
                        initial={{ opacity: 0, x: 10 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: 0.16 }}
                        style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 5 }}
                      >
                        <Box
                          sx={{
                            maxWidth: "86%",
                            p: 1.4,
                            bgcolor: "#2563EB",
                            color: "#FFFFFF",
                            borderRadius: "12px 12px 4px 12px",
                            fontSize: "13px",
                            lineHeight: 1.5,
                          }}
                        >
                          Client-side decryption, live presence, and Excalidraw boards are all synced.
                        </Box>
                        <Box sx={{ display: "flex", alignItems: "center", gap: 0.75 }}>
                          <Typography sx={{ fontSize: "11px", color: "#64748B" }}>10:43 AM</Typography>
                          <Box sx={{ display: "flex", alignItems: "center", gap: 0.4 }}>
                            {deliveryStep === 0 && (
                              <>
                                <Clock size={12} color="#64748B" />
                                <Typography sx={{ fontSize: "11px", color: "#64748B" }}>Sending</Typography>
                              </>
                            )}
                            {deliveryStep === 1 && (
                              <>
                                <Check size={13} color="#64748B" />
                                <Typography sx={{ fontSize: "11px", color: "#64748B" }}>Sent</Typography>
                              </>
                            )}
                            {deliveryStep === 2 && (
                              <>
                                <CheckCheck size={14} color="#475569" />
                                <Typography sx={{ fontSize: "11px", color: "#475569" }}>Delivered</Typography>
                              </>
                            )}
                            {deliveryStep === 3 && (
                              <>
                                <CheckCheck size={14} color="#2563EB" />
                                <Typography sx={{ fontSize: "11px", color: "#2563EB", fontWeight: 700 }}>
                                  Read
                                </Typography>
                              </>
                            )}
                          </Box>
                        </Box>
                      </motion.div>

                      {/* Typing pill */}
                      <Box
                        sx={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: 1,
                          px: 1.4,
                          py: 0.75,
                          borderRadius: "999px",
                          bgcolor: "#F8FAFC",
                          border: "1px solid #E2E8F0",
                          alignSelf: "flex-start",
                        }}
                      >
                        <Box sx={{ display: "flex", gap: 0.4 }}>
                          {[0, 0.15, 0.3].map((d) => (
                            <motion.span
                              key={d}
                              animate={{ y: [0, -3.5, 0], opacity: [0.4, 1, 0.4] }}
                              transition={{ duration: 0.9, repeat: Infinity, delay: d }}
                              style={{
                                width: 5,
                                height: 5,
                                borderRadius: "50%",
                                backgroundColor: "#2563EB",
                                display: "inline-block",
                              }}
                            />
                          ))}
                        </Box>
                        <Typography sx={{ fontSize: "11.5px", color: "#475569", fontWeight: 500 }}>
                          David Chen is typing…
                        </Typography>
                      </Box>
                    </motion.div>
                  )}

                  {activePreview === "calls" && (
                    <motion.div
                      key="calls"
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -8 }}
                      transition={{ duration: 0.22 }}
                      style={{ display: "flex", flexDirection: "column", gap: 18 }}
                    >
                      <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                        <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                          <Radio size={15} color="#059669" />
                          <Typography sx={{ fontSize: "13px", fontWeight: 700, color: "#0F172A" }}>
                            HD WebRTC Call • 04:18
                          </Typography>
                        </Box>
                        <Box
                          sx={{
                            px: 1,
                            py: 0.3,
                            borderRadius: "6px",
                            bgcolor: "#ECFDF5",
                            border: "1px solid #A7F3D0",
                            color: "#059669",
                            fontSize: "11px",
                            fontWeight: 700,
                          }}
                        >
                          TURN Encrypted
                        </Box>
                      </Box>

                      <Box sx={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 1.5 }}>
                        {[
                          { name: "Maya Rivera", role: "Product Lead", initials: "MR", color: "#2563EB", speaking: true },
                          { name: "You", role: "Engineering", initials: "YO", color: "#0F172A", speaking: false },
                        ].map((p) => (
                          <Box
                            key={p.name}
                            sx={{
                              bgcolor: "#F8FAFC",
                              border: p.speaking ? "1.5px solid #2563EB" : "1px solid #E2E8F0",
                              borderRadius: "14px",
                              p: { xs: 2, sm: 2.5 },
                              display: "flex",
                              flexDirection: "column",
                              alignItems: "center",
                              gap: 1.25,
                            }}
                          >
                            <Box
                              sx={{
                                width: 48,
                                height: 48,
                                borderRadius: "50%",
                                bgcolor: p.color,
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                                fontWeight: 800,
                                fontSize: "15px",
                                color: "#FFFFFF",
                              }}
                            >
                              {p.initials}
                            </Box>
                            <Box sx={{ textAlign: "center" }}>
                              <Typography sx={{ fontSize: "13px", fontWeight: 700, color: "#0F172A" }}>
                                {p.name}
                              </Typography>
                              <Typography sx={{ fontSize: "11px", color: "#64748B" }}>{p.role}</Typography>
                            </Box>
                            {p.speaking && (
                              <Box sx={{ display: "flex", gap: 0.4, height: 14, alignItems: "center" }}>
                                {[0.4, 0.9, 0.6, 1, 0.5].map((h, idx) => (
                                  <motion.span
                                    key={idx}
                                    animate={{ scaleY: [0.4, h, 0.3] }}
                                    transition={{ duration: 0.7, repeat: Infinity, delay: idx * 0.1 }}
                                    style={{
                                      width: 3,
                                      height: 12,
                                      borderRadius: 2,
                                      backgroundColor: "#2563EB",
                                      display: "inline-block",
                                    }}
                                  />
                                ))}
                              </Box>
                            )}
                          </Box>
                        ))}
                      </Box>

                      <Box sx={{ display: "flex", justifyContent: "center", gap: 1.5, pt: 1 }}>
                        {[
                          { icon: Mic, bg: "#F1F5F9", color: "#0F172A", label: "Mic" },
                          { icon: Video, bg: "#F1F5F9", color: "#0F172A", label: "Video" },
                          { icon: MonitorUp, bg: "#2563EB", color: "#FFFFFF", label: "Share" },
                          { icon: PhoneCall, bg: "#DC2626", color: "#FFFFFF", label: "End" },
                        ].map((btn) => {
                          const Icon = btn.icon;
                          return (
                            <Box
                              key={btn.label}
                              sx={{
                                width: 40,
                                height: 40,
                                borderRadius: "50%",
                                bgcolor: btn.bg,
                                border: "1px solid #E2E8F0",
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                                color: btn.color,
                              }}
                            >
                              <Icon size={17} />
                            </Box>
                          );
                        })}
                      </Box>
                    </motion.div>
                  )}

                  {activePreview === "workspace" && (
                    <motion.div
                      key="workspace"
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -8 }}
                      transition={{ duration: 0.22 }}
                      style={{ display: "flex", flexDirection: "column", gap: 12 }}
                    >
                      <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 0.5 }}>
                        <Typography sx={{ fontSize: "13px", fontWeight: 700, color: "#0F172A" }}>
                          Workspace Tickets & Excalidraw Board
                        </Typography>
                        <Box
                          sx={{
                            px: 1,
                            py: 0.3,
                            borderRadius: "6px",
                            bgcolor: "#EFF6FF",
                            color: "#2563EB",
                            fontSize: "11px",
                            fontWeight: 700,
                          }}
                        >
                          3 Active
                        </Box>
                      </Box>

                      {[
                        {
                          id: "TKT-104",
                          title: "Deploy Redis Pub/Sub cluster monitoring",
                          status: "In Progress",
                          bg: "#FEF3C7",
                          color: "#B45309",
                          priority: "High",
                        },
                        {
                          id: "TKT-105",
                          title: "Review onboarding Excalidraw architecture",
                          status: "Resolved",
                          bg: "#ECFDF5",
                          color: "#059669",
                          priority: "Medium",
                        },
                        {
                          id: "TKT-106",
                          title: "Upload 25MB encrypted release bundle",
                          status: "Open",
                          bg: "#EFF6FF",
                          color: "#2563EB",
                          priority: "Normal",
                        },
                      ].map((t) => (
                        <Box
                          key={t.id}
                          sx={{
                            p: 1.5,
                            bgcolor: "#F8FAFC",
                            border: "1px solid #E2E8F0",
                            borderRadius: "11px",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "space-between",
                            gap: 1.5,
                          }}
                        >
                          <Box sx={{ minWidth: 0 }}>
                            <Typography sx={{ fontSize: "11px", color: "#2563EB", fontWeight: 700 }}>
                              {t.id} • {t.priority}
                            </Typography>
                            <Typography sx={{ fontSize: "12.5px", fontWeight: 600, color: "#0F172A" }} noWrap>
                              {t.title}
                            </Typography>
                          </Box>
                          <Box
                            sx={{
                              px: 1.1,
                              py: 0.35,
                              borderRadius: "999px",
                              bgcolor: t.bg,
                              color: t.color,
                              fontSize: "11px",
                              fontWeight: 700,
                              whiteSpace: "nowrap",
                            }}
                          >
                            {t.status}
                          </Box>
                        </Box>
                      ))}
                    </motion.div>
                  )}

                  {activePreview === "security" && (
                    <motion.div
                      key="security"
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -8 }}
                      transition={{ duration: 0.22 }}
                      style={{ display: "flex", flexDirection: "column", gap: 14 }}
                    >
                      <Box sx={{ display: "flex", alignItems: "center", gap: 1.25 }}>
                        <Box
                          sx={{
                            width: 36,
                            height: 36,
                            borderRadius: "10px",
                            bgcolor: "#ECFDF5",
                            border: "1px solid #A7F3D0",
                            color: "#059669",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                          }}
                        >
                          <Lock size={18} />
                        </Box>
                        <Box>
                          <Typography sx={{ fontSize: "13.5px", fontWeight: 700, color: "#0F172A" }}>
                            Zero-Knowledge Encryption Flow
                          </Typography>
                          <Typography sx={{ fontSize: "11.5px", color: "#64748B" }}>
                            Private keys never leave your browser
                          </Typography>
                        </Box>
                      </Box>

                      {[
                        { step: "1. Key Derivation", detail: "libsodium derives keypair locally on sign in" },
                        { step: "2. Public Key Registry", detail: "Only your public key is published to MongoDB" },
                        { step: "3. Scoped Channels", detail: "Hub groups isolated per orgId:chatId" },
                      ].map((row) => (
                        <Box
                          key={row.step}
                          sx={{
                            p: 1.4,
                            borderRadius: "10px",
                            bgcolor: "#F8FAFC",
                            border: "1px solid #E2E8F0",
                          }}
                        >
                          <Typography sx={{ fontSize: "12.5px", fontWeight: 700, color: "#059669" }}>
                            {row.step}
                          </Typography>
                          <Typography sx={{ fontSize: "12px", color: "#475569", mt: 0.25 }}>
                            {row.detail}
                          </Typography>
                        </Box>
                      ))}
                    </motion.div>
                  )}
                </AnimatePresence>
              </Box>
            </Box>
          </motion.div>
        </Box>
      </Box>

      {/* ═══════════════════════════════════════════════════════════════════════
          ALL FEATURES SECTION (#F8FAFC SUBTLE SURFACE)
          ═══════════════════════════════════════════════════════════════════════ */}
      <Box
        id="features"
        sx={{
          bgcolor: "#F8FAFC",
          borderTop: "1px solid #E2E8F0",
          borderBottom: "1px solid #E2E8F0",
          py: { xs: 6, md: 9 },
        }}
      >
        <Box sx={{ maxWidth: 1200, mx: "auto", px: { xs: 2, sm: 4 } }}>
          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.2 }}
            variants={fadeUp}
          >
            <Box sx={{ textAlign: "center", maxWidth: 660, mx: "auto", mb: { xs: 4, md: 6 } }}>
              <Typography
                sx={{
                  fontSize: "12px",
                  fontWeight: 800,
                  letterSpacing: "0.1em",
                  color: "#2563EB",
                  textTransform: "uppercase",
                  mb: 1,
                }}
              >
                Everything Your Team Needs
              </Typography>
              <Typography
                component="h2"
                sx={{
                  fontSize: { xs: "1.6rem", sm: "2.1rem", md: "2.45rem" },
                  fontWeight: 800,
                  letterSpacing: "-0.03em",
                  color: "#0F172A",
                  mb: 1.5,
                  lineHeight: 1.15,
                }}
              >
                Built for speed, privacy, and team clarity.
              </Typography>
              <Typography sx={{ color: "#475569", fontSize: { xs: "14.5px", sm: "15.5px" }, lineHeight: 1.6 }}>
                Every layer of PingMe — from real-time chat and WebRTC calling to tickets and whiteboards — works together seamlessly.
              </Typography>
            </Box>
          </motion.div>

          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: { xs: "1fr", sm: "repeat(2, 1fr)", lg: "repeat(3, 1fr)" },
              gap: 2.5,
            }}
          >
            {FEATURES.map((f, idx) => {
              const Icon = f.icon;
              return (
                <motion.div
                  key={f.title}
                  initial="hidden"
                  whileInView="visible"
                  viewport={{ once: true, amount: 0.12 }}
                  custom={idx * 0.05}
                  variants={fadeUp}
                  whileHover={{ y: -4 }}
                  transition={{ duration: 0.2 }}
                >
                  <Box
                    sx={{
                      height: "100%",
                      p: { xs: 2.5, sm: 3 },
                      borderRadius: "14px",
                      bgcolor: "#FFFFFF",
                      border: "1px solid #E2E8F0",
                      display: "flex",
                      flexDirection: "column",
                      gap: 1.75,
                      transition: "border-color 0.2s ease, box-shadow 0.2s ease",
                      "&:hover": {
                        borderColor: "#CBD5E1",
                        boxShadow: "0 12px 28px -10px rgba(15,23,42,0.08)",
                      },
                    }}
                  >
                    <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 1 }}>
                      <Box
                        sx={{
                          width: 42,
                          height: 42,
                          borderRadius: "10px",
                          bgcolor: f.accentBg,
                          border: `1px solid ${f.accentBorder}`,
                          color: f.accentText,
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          flexShrink: 0,
                        }}
                      >
                        <Icon size={20} />
                      </Box>
                      <Box
                        sx={{
                          px: 1.1,
                          py: 0.35,
                          borderRadius: "999px",
                          bgcolor: "#F8FAFC",
                          border: "1px solid #E2E8F0",
                          color: "#475569",
                          fontSize: "11px",
                          fontWeight: 700,
                        }}
                      >
                        {f.badge}
                      </Box>
                    </Box>

                    <Box>
                      <Typography sx={{ fontWeight: 700, fontSize: "16px", color: "#0F172A", mb: 0.75 }}>
                        {f.title}
                      </Typography>
                      <Typography sx={{ fontSize: "14px", color: "#475569", lineHeight: 1.6 }}>
                        {f.desc}
                      </Typography>
                    </Box>
                  </Box>
                </motion.div>
              );
            })}
          </Box>
        </Box>
      </Box>

      {/* ═══════════════════════════════════════════════════════════════════════
          SECURITY & WORKSPACE HIGHLIGHTS
          ═══════════════════════════════════════════════════════════════════════ */}
      <Box
        id="security"
        sx={{
          maxWidth: 1200,
          mx: "auto",
          px: { xs: 2, sm: 4 },
          py: { xs: 6, md: 9 },
        }}
      >
        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 0.15 }}
          variants={fadeUp}
        >
          <Box
            sx={{
              p: { xs: 2.5, sm: 4, md: 5 },
              borderRadius: "18px",
              bgcolor: "#F8FAFC",
              border: "1px solid #E2E8F0",
              display: "grid",
              gridTemplateColumns: { xs: "1fr", md: "1.1fr 0.9fr" },
              gap: { xs: 3.5, md: 4.5 },
              alignItems: "center",
            }}
          >
            <Box>
              <Box sx={{ display: "inline-flex", alignItems: "center", gap: 0.85, color: "#059669", mb: 1.5 }}>
                <Shield size={16} />
                <Typography sx={{ fontSize: "12px", fontWeight: 800, letterSpacing: "0.08em", textTransform: "uppercase" }}>
                  Enterprise-Grade Isolation
                </Typography>
              </Box>
              <Typography
                sx={{
                  fontSize: { xs: "1.5rem", sm: "1.9rem", md: "2.1rem" },
                  fontWeight: 800,
                  color: "#0F172A",
                  letterSpacing: "-0.025em",
                  lineHeight: 1.2,
                  mb: 1.5,
                }}
              >
                Your conversations stay private. Your teams stay organized.
              </Typography>
              <Typography sx={{ color: "#475569", fontSize: { xs: "14px", sm: "15px" }, lineHeight: 1.65, mb: 3 }}>
                Each organization has isolated SignalR groups, role-based access policies, member management controls, custom themes, and secure OTP password recovery backed by Redis.
              </Typography>

              <Box
                sx={{
                  display: "grid",
                  gridTemplateColumns: { xs: "1fr", sm: "repeat(2, 1fr)" },
                  gap: 1.5,
                }}
              >
                {[
                  { icon: Bell, text: "Redis Pub/Sub Notifications" },
                  { icon: FileText, text: "25 MB Attachments" },
                  { icon: Palette, text: "Custom Workspace Themes" },
                  { icon: Users, text: "Owner, Admin & Member Roles" },
                ].map((item) => {
                  const Icon = item.icon;
                  return (
                    <Box key={item.text} sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                      <Icon size={15} color="#2563EB" />
                      <Typography sx={{ fontSize: "13.5px", fontWeight: 600, color: "#1E293B" }}>
                        {item.text}
                      </Typography>
                    </Box>
                  );
                })}
              </Box>
            </Box>

            <Box sx={{ display: "flex", flexDirection: "column", gap: 1.25 }}>
              {[
                { label: "Authentication", value: "JWT Bearer + Google OAuth 2.0" },
                { label: "Encryption Engine", value: "Libsodium Client-Side Keys" },
                { label: "Realtime Transport", value: "SignalR WebSockets + Redis" },
                { label: "Calling Infrastructure", value: "WebRTC + Metered TURN" },
              ].map((spec) => (
                <Box
                  key={spec.label}
                  sx={{
                    p: 2,
                    borderRadius: "12px",
                    bgcolor: "#FFFFFF",
                    border: "1px solid #E2E8F0",
                    display: "flex",
                    flexDirection: { xs: "column", sm: "row" },
                    justifyContent: "space-between",
                    alignItems: { xs: "flex-start", sm: "center" },
                    gap: { xs: 0.4, sm: 2 },
                  }}
                >
                  <Typography sx={{ fontSize: "12.5px", color: "#64748B", fontWeight: 600 }}>
                    {spec.label}
                  </Typography>
                  <Typography
                    sx={{
                      fontSize: "13px",
                      color: "#0F172A",
                      fontWeight: 700,
                      textAlign: { xs: "left", sm: "right" },
                    }}
                  >
                    {spec.value}
                  </Typography>
                </Box>
              ))}
            </Box>
          </Box>
        </motion.div>
      </Box>

      {/* ═══════════════════════════════════════════════════════════════════════
          HOW IT WORKS / ONBOARDING WORKFLOW
          ═══════════════════════════════════════════════════════════════════════ */}
      <Box
        id="workflow"
        sx={{
          bgcolor: "#F8FAFC",
          borderTop: "1px solid #E2E8F0",
          borderBottom: "1px solid #E2E8F0",
          py: { xs: 6, md: 9 },
        }}
      >
        <Box sx={{ maxWidth: 1200, mx: "auto", px: { xs: 2, sm: 4 } }}>
          <motion.div
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, amount: 0.2 }}
            variants={fadeUp}
          >
            <Box sx={{ textAlign: "center", maxWidth: 620, mx: "auto", mb: { xs: 4, md: 5 } }}>
              <Typography
                sx={{
                  fontSize: "12px",
                  fontWeight: 800,
                  letterSpacing: "0.1em",
                  color: "#2563EB",
                  textTransform: "uppercase",
                  mb: 1,
                }}
              >
                Get Live in Under a Minute
              </Typography>
              <Typography
                sx={{
                  fontSize: { xs: "1.6rem", sm: "2rem", md: "2.25rem" },
                  fontWeight: 800,
                  color: "#0F172A",
                  letterSpacing: "-0.025em",
                  lineHeight: 1.2,
                }}
              >
                From sign in to your team workspace in 3 steps
              </Typography>
            </Box>
          </motion.div>

          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: { xs: "1fr", md: "repeat(3, 1fr)" },
              gap: 2.5,
            }}
          >
            {WORKFLOW_STEPS.map((w, idx) => {
              const Icon = w.icon;
              return (
                <motion.div
                  key={w.step}
                  initial="hidden"
                  whileInView="visible"
                  viewport={{ once: true, amount: 0.15 }}
                  custom={idx * 0.08}
                  variants={fadeUp}
                >
                  <Box
                    sx={{
                      height: "100%",
                      p: { xs: 2.5, sm: 3 },
                      borderRadius: "14px",
                      bgcolor: "#FFFFFF",
                      border: "1px solid #E2E8F0",
                    }}
                  >
                    <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", mb: 2 }}>
                      <Typography sx={{ fontSize: "22px", fontWeight: 900, color: "#2563EB" }}>
                        {w.step}
                      </Typography>
                      <Box
                        sx={{
                          width: 36,
                          height: 36,
                          borderRadius: "10px",
                          bgcolor: "#EFF6FF",
                          border: "1px solid #DBEAFE",
                          color: "#2563EB",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                        }}
                      >
                        <Icon size={18} />
                      </Box>
                    </Box>
                    <Typography sx={{ fontWeight: 700, fontSize: "16px", color: "#0F172A", mb: 0.75 }}>
                      {w.title}
                    </Typography>
                    <Typography sx={{ fontSize: "14px", color: "#475569", lineHeight: 1.6 }}>
                      {w.desc}
                    </Typography>
                  </Box>
                </motion.div>
              );
            })}
          </Box>
        </Box>
      </Box>

      {/* ═══════════════════════════════════════════════════════════════════════
          FINAL CTA & FOOTER (FLAT WHITE CARD)
          ═══════════════════════════════════════════════════════════════════════ */}
      <Box
        sx={{
          maxWidth: 1200,
          mx: "auto",
          px: { xs: 2, sm: 4 },
          pt: { xs: 6, md: 8 },
          pb: 5,
        }}
      >
        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 0.2 }}
          variants={fadeUp}
        >
          <Box
            sx={{
              p: { xs: 3, sm: 5, md: 6 },
              borderRadius: "18px",
              bgcolor: "#F8FAFC",
              border: "1px solid #E2E8F0",
              textAlign: "center",
            }}
          >
            <Typography
              sx={{
                fontSize: { xs: "1.6rem", sm: "2.1rem", md: "2.35rem" },
                fontWeight: 900,
                letterSpacing: "-0.03em",
                color: "#0F172A",
                mb: 1.25,
                lineHeight: 1.15,
              }}
            >
              Bring your team into PingMe today.
            </Typography>
            <Typography
              sx={{
                color: "#475569",
                fontSize: { xs: "14.5px", sm: "15.5px" },
                maxWidth: 540,
                mx: "auto",
                mb: 3.5,
                lineHeight: 1.6,
              }}
            >
              Sign in to jump straight back into your active workspace, or create an account to launch or join a team.
            </Typography>
            <Box
              sx={{
                display: "flex",
                flexDirection: { xs: "column", sm: "row" },
                justifyContent: "center",
                gap: 1.5,
              }}
            >
              <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
                <Button
                  variant="contained"
                  size="large"
                  fullWidth
                  onClick={onGetStarted}
                  endIcon={<ArrowRight size={17} />}
                  sx={{
                    bgcolor: "#0F172A",
                    color: "#FFFFFF",
                    fontWeight: 700,
                    fontSize: "15px",
                    textTransform: "none",
                    px: 3.5,
                    py: 1.35,
                    borderRadius: "10px",
                    boxShadow: "none",
                    "&:hover": { bgcolor: "#1E293B" },
                  }}
                >
                  Get Started
                </Button>
              </motion.div>
              <Button
                variant="outlined"
                size="large"
                onClick={onSignIn}
                sx={{
                  color: "#0F172A",
                  borderColor: "#CBD5E1",
                  bgcolor: "#FFFFFF",
                  fontWeight: 700,
                  fontSize: "15px",
                  textTransform: "none",
                  px: 3,
                  py: 1.35,
                  borderRadius: "10px",
                  "&:hover": { borderColor: "#94A3B8", bgcolor: "#F1F5F9" },
                }}
              >
                Sign In
              </Button>
            </Box>
          </Box>
        </motion.div>

        <Box
          sx={{
            mt: 5,
            pt: 3,
            borderTop: "1px solid #E2E8F0",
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
