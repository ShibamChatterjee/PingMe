import { useEffect, useRef, useState } from "react";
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
    accent: "#3B82F6",
    badge: "SignalR + Redis",
    title: "Real-Time Messaging & Presence",
    desc: "Sub-second WebSocket delivery with live typing indicators, online status dots, unread counters, and real-time read receipts.",
  },
  {
    icon: ShieldCheck,
    accent: "#10B981",
    badge: "Libsodium E2EE",
    title: "End-to-End Encrypted Chats",
    desc: "Identity keys are derived directly on your device so private messages and channel threads remain readable only by participants.",
  },
  {
    icon: Video,
    accent: "#8B5CF6",
    badge: "WebRTC + TURN",
    title: "HD Audio, Video & Screen Share",
    desc: "Launch instant 1-on-1 voice or video calls with one-click screen sharing, call state overlays, and automatic in-chat call logs.",
  },
  {
    icon: Layers,
    accent: "#F59E0B",
    badge: "Multi-Tenant",
    title: "Workspaces, Channels & RBAC",
    desc: "Switch between organizations from one sleek rail. Organize public or private channels, invite teammates via code, and manage roles.",
  },
  {
    icon: Ticket,
    accent: "#EC4899",
    badge: "Issue Tracking",
    title: "Built-In Support Ticketing",
    desc: "Toggle a full ticket workflow inside any workspace — track priorities, statuses, comments, and file attachments alongside chat.",
  },
  {
    icon: PenTool,
    accent: "#06B6D4",
    badge: "Excalidraw + Files",
    title: "Whiteboards, Files & Rich Media",
    desc: "Sketch ideas on collaborative Excalidraw canvases, upload files up to 25 MB, and react with rich formatting, emojis, and GIFs.",
  },
];

const WORKFLOW_STEPS = [
  {
    step: "01",
    title: "Sign Up in Seconds",
    desc: "Create your account with Email or Google SSO. Your client-side encryption keys are initialized automatically.",
    icon: Sparkles,
  },
  {
    step: "02",
    title: "Create or Join a Workspace",
    desc: "Launch a fresh organization with custom starter channels or enter an invite code to join your team right away.",
    icon: Users,
  },
  {
    step: "03",
    title: "Collaborate Instantly",
    desc: "Message in real time, start HD video calls, manage tickets, and brainstorm on shared whiteboards in one unified space.",
    icon: MessageSquare,
  },
];

const fadeUp = {
  hidden: { opacity: 0, y: 24 },
  visible: (delay = 0) => ({
    opacity: 1,
    y: 0,
    transition: { duration: 0.55, delay, ease: [0.16, 1, 0.3, 1] as const },
  }),
};

export function LandingPage({ onGetStarted, onSignIn }: LandingPageProps) {
  const scrollContainerRef = useRef<HTMLDivElement>(null);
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
      ref={scrollContainerRef}
      sx={{
        height: "100vh",
        width: "100vw",
        overflowY: "auto",
        overflowX: "hidden",
        bgcolor: "#0B1220",
        color: "#F8FAFC",
        position: "relative",
        scrollBehavior: "smooth",
      }}
    >
      {/* Subtle animated background grid & ambient glows */}
      <Box
        sx={{
          position: "fixed",
          inset: 0,
          pointerEvents: "none",
          zIndex: 0,
          backgroundImage:
            "radial-gradient(rgba(148,163,184,0.08) 1px, transparent 1px)",
          backgroundSize: "28px 28px",
          maskImage: "radial-gradient(ellipse 80% 70% at 50% 20%, #000 50%, transparent 100%)",
        }}
      />
      <motion.div
        animate={{ y: [0, -18, 0], opacity: [0.45, 0.65, 0.45] }}
        transition={{ duration: 10, repeat: Infinity, ease: "easeInOut" }}
        style={{
          position: "fixed",
          top: -180,
          right: -120,
          width: 480,
          height: 480,
          borderRadius: "50%",
          background: "radial-gradient(circle, rgba(37,99,235,0.22) 0%, transparent 70%)",
          filter: "blur(50px)",
          pointerEvents: "none",
          zIndex: 0,
        }}
      />
      <motion.div
        animate={{ y: [0, 20, 0], opacity: [0.35, 0.55, 0.35] }}
        transition={{ duration: 13, repeat: Infinity, ease: "easeInOut", delay: 2 }}
        style={{
          position: "fixed",
          bottom: -180,
          left: -140,
          width: 460,
          height: 460,
          borderRadius: "50%",
          background: "radial-gradient(circle, rgba(16,185,129,0.16) 0%, transparent 70%)",
          filter: "blur(60px)",
          pointerEvents: "none",
          zIndex: 0,
        }}
      />

      {/* ═══════════════════════════════════════════════════════════════════════
          STICKY TOP NAVIGATION
          ═══════════════════════════════════════════════════════════════════════ */}
      <Box
        component="header"
        sx={{
          position: "sticky",
          top: 0,
          zIndex: 30,
          backdropFilter: "blur(14px)",
          bgcolor: "rgba(11, 18, 32, 0.82)",
          borderBottom: "1px solid rgba(30, 41, 59, 0.9)",
        }}
      >
        <Box
          sx={{
            maxWidth: 1200,
            mx: "auto",
            px: { xs: 2.5, sm: 4 },
            height: 70,
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          {/* Logo */}
          <Box sx={{ display: "flex", alignItems: "center", gap: 1.4 }}>
            <Box
              sx={{
                width: 36,
                height: 36,
                borderRadius: "10px",
                bgcolor: "#FFFFFF",
                color: "#0B1220",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                fontWeight: 900,
                fontSize: "18px",
                boxShadow: "0 4px 14px rgba(0,0,0,0.35)",
              }}
            >
              P
            </Box>
            <Typography sx={{ fontWeight: 800, fontSize: "18px", letterSpacing: "-0.02em", color: "#FFFFFF" }}>
              PingMe
            </Typography>
            <Box
              sx={{
                display: { xs: "none", sm: "inline-flex" },
                px: 1,
                py: 0.25,
                borderRadius: "6px",
                bgcolor: "#1E293B",
                border: "1px solid #334155",
                color: "#94A3B8",
                fontSize: "10px",
                fontWeight: 700,
                letterSpacing: "0.08em",
              }}
            >
              WORKSPACE
            </Box>
          </Box>

          {/* Nav Links */}
          <Box sx={{ display: { xs: "none", md: "flex" }, alignItems: "center", gap: 3.5 }}>
            {[
              { label: "Live Preview", id: "preview" },
              { label: "Features", id: "features" },
              { label: "Security", id: "security" },
              { label: "How It Works", id: "workflow" },
            ].map((item) => (
              <Typography
                key={item.id}
                onClick={() => scrollToSection(item.id)}
                sx={{
                  fontSize: "13.5px",
                  fontWeight: 600,
                  color: "#94A3B8",
                  cursor: "pointer",
                  transition: "color 0.15s ease",
                  "&:hover": { color: "#FFFFFF" },
                }}
              >
                {item.label}
              </Typography>
            ))}
          </Box>

          {/* Auth CTAs */}
          <Box sx={{ display: "flex", alignItems: "center", gap: 1.25 }}>
            <Button
              variant="text"
              onClick={onSignIn}
              sx={{
                color: "#E2E8F0",
                fontWeight: 600,
                fontSize: "13.5px",
                textTransform: "none",
                px: 2,
                borderRadius: "9px",
                "&:hover": { bgcolor: "rgba(255,255,255,0.06)", color: "#FFFFFF" },
              }}
            >
              Sign In
            </Button>
            <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}>
              <Button
                variant="contained"
                onClick={onGetStarted}
                endIcon={<ArrowRight size={15} />}
                sx={{
                  bgcolor: "#2563EB",
                  color: "#FFFFFF",
                  fontWeight: 700,
                  fontSize: "13.5px",
                  textTransform: "none",
                  px: 2.25,
                  py: 0.9,
                  borderRadius: "9px",
                  boxShadow: "0 6px 20px -6px rgba(37,99,235,0.7)",
                  "&:hover": { bgcolor: "#1D4ED8" },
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
          position: "relative",
          zIndex: 2,
          maxWidth: 1200,
          mx: "auto",
          px: { xs: 2.5, sm: 4 },
          pt: { xs: 6, md: 9 },
          pb: { xs: 7, md: 10 },
        }}
      >
        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: { xs: "1fr", lg: "1.05fr 0.95fr" },
            gap: { xs: 5, lg: 6 },
            alignItems: "center",
          }}
        >
          {/* Left Hero Copy */}
          <Box>
            <motion.div
              initial="hidden"
              animate="visible"
              custom={0}
              variants={fadeUp}
            >
              <Box
                sx={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 1,
                  px: 1.5,
                  py: 0.6,
                  borderRadius: "999px",
                  bgcolor: "rgba(37,99,235,0.12)",
                  border: "1px solid rgba(59,130,246,0.32)",
                  mb: 3,
                }}
              >
                <Box
                  sx={{
                    width: 8,
                    height: 8,
                    borderRadius: "50%",
                    bgcolor: "#10B981",
                    boxShadow: "0 0 0 4px rgba(16,185,129,0.2)",
                  }}
                />
                <Typography sx={{ fontSize: "12px", fontWeight: 700, color: "#93C5FD" }}>
                  End-to-End Encrypted • Real-Time SignalR & WebRTC
                </Typography>
              </Box>
            </motion.div>

            <motion.div initial="hidden" animate="visible" custom={0.08} variants={fadeUp}>
              <Typography
                component="h1"
                sx={{
                  fontWeight: 900,
                  letterSpacing: "-0.04em",
                  lineHeight: 1.07,
                  fontSize: { xs: "2.5rem", sm: "3.25rem", md: "3.75rem" },
                  color: "#FFFFFF",
                  mb: 2.5,
                }}
              >
                Where conversations feel instant.
              </Typography>
            </motion.div>

            <motion.div initial="hidden" animate="visible" custom={0.16} variants={fadeUp}>
              <Typography
                sx={{
                  color: "#94A3B8",
                  fontSize: { xs: "15.5px", sm: "17px" },
                  lineHeight: 1.65,
                  maxWidth: 560,
                  mb: 4,
                }}
              >
                Real-time messaging, presence, HD video calls, collaborative whiteboards, and
                support ticketing — all inside one encrypted, multi-workspace hub built for fast-moving teams.
              </Typography>
            </motion.div>

            <motion.div initial="hidden" animate="visible" custom={0.24} variants={fadeUp}>
              <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1.75, mb: 4.5 }}>
                <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}>
                  <Button
                    variant="contained"
                    size="large"
                    onClick={onGetStarted}
                    endIcon={<ArrowRight size={17} />}
                    sx={{
                      bgcolor: "#2563EB",
                      color: "#FFFFFF",
                      fontWeight: 700,
                      fontSize: "15px",
                      textTransform: "none",
                      px: 3.5,
                      py: 1.45,
                      borderRadius: "11px",
                      boxShadow: "0 12px 28px -8px rgba(37,99,235,0.65)",
                      "&:hover": { bgcolor: "#1D4ED8" },
                    }}
                  >
                    Get Started
                  </Button>
                </motion.div>

                <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
                  <Button
                    variant="outlined"
                    size="large"
                    onClick={onSignIn}
                    sx={{
                      color: "#E2E8F0",
                      borderColor: "#334155",
                      bgcolor: "rgba(17,28,51,0.65)",
                      fontWeight: 700,
                      fontSize: "15px",
                      textTransform: "none",
                      px: 3.25,
                      py: 1.45,
                      borderRadius: "11px",
                      "&:hover": {
                        borderColor: "#64748B",
                        bgcolor: "#182441",
                        color: "#FFFFFF",
                      },
                    }}
                  >
                    Sign In to Workspace
                  </Button>
                </motion.div>
              </Box>
            </motion.div>

            {/* Quick Capability Strip */}
            <motion.div initial="hidden" animate="visible" custom={0.32} variants={fadeUp}>
              <Box
                sx={{
                  display: "grid",
                  gridTemplateColumns: { xs: "repeat(2, 1fr)", sm: "repeat(4, 1fr)" },
                  gap: 1.5,
                  pt: 3,
                  borderTop: "1px solid #1E293B",
                }}
              >
                {[
                  { label: "SignalR Sockets", sub: "Zero-lag sync" },
                  { label: "Libsodium E2EE", sub: "Device-side keys" },
                  { label: "WebRTC Calls", sub: "Audio, Video, Screen" },
                  { label: "Multi-Org", sub: "Roles & Tickets" },
                ].map((stat) => (
                  <Box key={stat.label}>
                    <Typography sx={{ fontSize: "13px", fontWeight: 700, color: "#FFFFFF" }}>
                      {stat.label}
                    </Typography>
                    <Typography sx={{ fontSize: "11.5px", color: "#64748B" }}>
                      {stat.sub}
                    </Typography>
                  </Box>
                ))}
              </Box>
            </motion.div>
          </Box>

          {/* Right Interactive Product Showcase */}
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            transition={{ duration: 0.7, delay: 0.15, ease: [0.16, 1, 0.3, 1] }}
          >
            <Box
              sx={{
                bgcolor: "#111C33",
                borderRadius: "20px",
                border: "1px solid #24314F",
                boxShadow: "0 30px 70px -15px rgba(0,0,0,0.65)",
                overflow: "hidden",
              }}
            >
              {/* Window Top Bar + Interactive Mode Switcher */}
              <Box
                sx={{
                  px: 2.25,
                  py: 1.5,
                  bgcolor: "#0E172A",
                  borderBottom: "1px solid #1E293B",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  flexWrap: "wrap",
                  gap: 1,
                }}
              >
                <Box sx={{ display: "flex", alignItems: "center", gap: 0.8 }}>
                  <Box sx={{ width: 10, height: 10, borderRadius: "50%", bgcolor: "#EF4444" }} />
                  <Box sx={{ width: 10, height: 10, borderRadius: "50%", bgcolor: "#F59E0B" }} />
                  <Box sx={{ width: 10, height: 10, borderRadius: "50%", bgcolor: "#10B981" }} />
                </Box>

                <Box sx={{ display: "flex", gap: 0.5, bgcolor: "#16213A", p: 0.4, borderRadius: "9px" }}>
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
                        px: 1.35,
                        py: 0.45,
                        borderRadius: "7px",
                        fontSize: "11.5px",
                        fontWeight: 700,
                        cursor: "pointer",
                        bgcolor: activePreview === t.id ? "#2563EB" : "transparent",
                        color: activePreview === t.id ? "#FFFFFF" : "#94A3B8",
                        transition: "all 0.18s ease",
                        "&:hover": { color: "#FFFFFF" },
                      }}
                    >
                      {t.label}
                    </Box>
                  ))}
                </Box>
              </Box>

              {/* Animated Preview Body */}
              <Box sx={{ p: 2.5, minHeight: 370, display: "flex", flexDirection: "column", justifyContent: "space-between" }}>
                <AnimatePresence mode="wait">
                  {activePreview === "chat" && (
                    <motion.div
                      key="chat"
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      transition={{ duration: 0.25 }}
                      style={{ display: "flex", flexDirection: "column", gap: 16 }}
                    >
                      {/* Channel header */}
                      <Box
                        sx={{
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "space-between",
                          pb: 1.5,
                          borderBottom: "1px solid #1E293B",
                        }}
                      >
                        <Box sx={{ display: "flex", alignItems: "center", gap: 1.25 }}>
                          <Box
                            sx={{
                              width: 30,
                              height: 30,
                              borderRadius: "8px",
                              bgcolor: "#1E293B",
                              display: "flex",
                              alignItems: "center",
                              justifyContent: "center",
                              color: "#60A5FA",
                            }}
                          >
                            <Hash size={15} />
                          </Box>
                          <Box>
                            <Typography sx={{ fontWeight: 700, fontSize: "13.5px", color: "#FFFFFF" }}>
                              product-engineering
                            </Typography>
                            <Typography sx={{ fontSize: "11px", color: "#10B981", fontWeight: 600 }}>
                              18 online • E2EE active
                            </Typography>
                          </Box>
                        </Box>
                        <Box sx={{ display: "flex", alignItems: "center", gap: 0.75 }}>
                          <Box sx={{ px: 1, py: 0.35, borderRadius: "6px", bgcolor: "#182441", color: "#93C5FD", fontSize: "11px", fontWeight: 600 }}>
                            Live Sync
                          </Box>
                        </Box>
                      </Box>

                      {/* Incoming message */}
                      <motion.div
                        initial={{ opacity: 0, x: -12 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: 0.1 }}
                        style={{ display: "flex", gap: 12, alignItems: "flex-start" }}
                      >
                        <Box sx={{ position: "relative", flexShrink: 0 }}>
                          <Box
                            sx={{
                              width: 34,
                              height: 34,
                              borderRadius: "50%",
                              bgcolor: "#1E40AF",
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
                              border: "2px solid #111C33",
                            }}
                          />
                        </Box>
                        <Box sx={{ flex: 1 }}>
                          <Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: 0.4 }}>
                            <Typography sx={{ fontWeight: 700, fontSize: "12.5px", color: "#FFFFFF" }}>
                              Maya Rivera
                            </Typography>
                            <Typography sx={{ fontSize: "11px", color: "#64748B" }}>10:42 AM</Typography>
                          </Box>
                          <Box
                            sx={{
                              p: 1.4,
                              bgcolor: "#182441",
                              border: "1px solid #24314F",
                              borderRadius: "4px 12px 12px 12px",
                              color: "#E2E8F0",
                              fontSize: "13px",
                              lineHeight: 1.5,
                            }}
                          >
                            SignalR WebSockets and Redis Pub/Sub are humming in production. Zero lag!
                          </Box>
                        </Box>
                      </motion.div>

                      {/* Outgoing message with animated delivery status */}
                      <motion.div
                        initial={{ opacity: 0, x: 12 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: 0.2 }}
                        style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 5 }}
                      >
                        <Box
                          sx={{
                            maxWidth: "85%",
                            p: 1.4,
                            bgcolor: "#2563EB",
                            color: "#FFFFFF",
                            borderRadius: "12px 12px 4px 12px",
                            fontSize: "13px",
                            lineHeight: 1.5,
                            boxShadow: "0 8px 20px -8px rgba(37,99,235,0.65)",
                          }}
                        >
                          Awesome! Client-side decryption and Excalidraw sync are ready for the whole team.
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
                                <Check size={13} color="#94A3B8" />
                                <Typography sx={{ fontSize: "11px", color: "#94A3B8" }}>Sent</Typography>
                              </>
                            )}
                            {deliveryStep === 2 && (
                              <>
                                <CheckCheck size={14} color="#94A3B8" />
                                <Typography sx={{ fontSize: "11px", color: "#94A3B8" }}>Delivered</Typography>
                              </>
                            )}
                            {deliveryStep === 3 && (
                              <>
                                <CheckCheck size={14} color="#60A5FA" />
                                <Typography sx={{ fontSize: "11px", color: "#60A5FA", fontWeight: 700 }}>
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
                          bgcolor: "#182441",
                          border: "1px solid #24314F",
                          alignSelf: "flex-start",
                        }}
                      >
                        <Box sx={{ display: "flex", gap: 0.4 }}>
                          {[0, 0.15, 0.3].map((d) => (
                            <motion.span
                              key={d}
                              animate={{ y: [0, -4, 0], opacity: [0.4, 1, 0.4] }}
                              transition={{ duration: 0.9, repeat: Infinity, delay: d }}
                              style={{
                                width: 5,
                                height: 5,
                                borderRadius: "50%",
                                backgroundColor: "#60A5FA",
                                display: "inline-block",
                              }}
                            />
                          ))}
                        </Box>
                        <Typography sx={{ fontSize: "11.5px", color: "#94A3B8", fontWeight: 500 }}>
                          David Chen is typing…
                        </Typography>
                      </Box>
                    </motion.div>
                  )}

                  {activePreview === "calls" && (
                    <motion.div
                      key="calls"
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      transition={{ duration: 0.25 }}
                      style={{ display: "flex", flexDirection: "column", gap: 18 }}
                    >
                      <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                        <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                          <Radio size={15} color="#10B981" />
                          <Typography sx={{ fontSize: "13px", fontWeight: 700, color: "#FFFFFF" }}>
                            HD WebRTC Call • 04:18
                          </Typography>
                        </Box>
                        <Box sx={{ px: 1, py: 0.3, borderRadius: "6px", bgcolor: "rgba(16,185,129,0.14)", color: "#34D399", fontSize: "11px", fontWeight: 700 }}>
                          TURN Encrypted
                        </Box>
                      </Box>

                      <Box sx={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 1.5 }}>
                        {[
                          { name: "Maya Rivera", role: "Product Lead", initials: "MR", color: "#1E40AF", speaking: true },
                          { name: "You", role: "Engineering", initials: "YO", color: "#0F766E", speaking: false },
                        ].map((p) => (
                          <Box
                            key={p.name}
                            sx={{
                              bgcolor: "#182441",
                              border: p.speaking ? "1.5px solid #3B82F6" : "1px solid #24314F",
                              borderRadius: "14px",
                              p: 2.5,
                              display: "flex",
                              flexDirection: "column",
                              alignItems: "center",
                              gap: 1.25,
                            }}
                          >
                            <Box
                              sx={{
                                width: 52,
                                height: 52,
                                borderRadius: "50%",
                                bgcolor: p.color,
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                                fontWeight: 800,
                                fontSize: "16px",
                                color: "#FFFFFF",
                              }}
                            >
                              {p.initials}
                            </Box>
                            <Box sx={{ textAlign: "center" }}>
                              <Typography sx={{ fontSize: "13px", fontWeight: 700, color: "#FFFFFF" }}>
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
                                      backgroundColor: "#60A5FA",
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
                          { icon: Mic, bg: "#1E293B", label: "Mic" },
                          { icon: Video, bg: "#1E293B", label: "Video" },
                          { icon: MonitorUp, bg: "#2563EB", label: "Share" },
                          { icon: PhoneCall, bg: "#DC2626", label: "End" },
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
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                                color: "#FFFFFF",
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
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      transition={{ duration: 0.25 }}
                      style={{ display: "flex", flexDirection: "column", gap: 12 }}
                    >
                      <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 0.5 }}>
                        <Typography sx={{ fontSize: "13px", fontWeight: 700, color: "#FFFFFF" }}>
                          Workspace Tickets & Excalidraw Board
                        </Typography>
                        <Box sx={{ px: 1, py: 0.3, borderRadius: "6px", bgcolor: "#1E293B", color: "#93C5FD", fontSize: "11px", fontWeight: 700 }}>
                          3 Active
                        </Box>
                      </Box>

                      {[
                        {
                          id: "TKT-104",
                          title: "Deploy Redis Pub/Sub cluster monitoring",
                          status: "In Progress",
                          statusColor: "#F59E0B",
                          priority: "High",
                        },
                        {
                          id: "TKT-105",
                          title: "Review onboarding Excalidraw architecture",
                          status: "Resolved",
                          statusColor: "#10B981",
                          priority: "Medium",
                        },
                        {
                          id: "TKT-106",
                          title: "Upload 25MB encrypted release bundle",
                          status: "Open",
                          statusColor: "#3B82F6",
                          priority: "Normal",
                        },
                      ].map((t) => (
                        <Box
                          key={t.id}
                          sx={{
                            p: 1.5,
                            bgcolor: "#182441",
                            border: "1px solid #24314F",
                            borderRadius: "11px",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "space-between",
                            gap: 1.5,
                          }}
                        >
                          <Box sx={{ minWidth: 0 }}>
                            <Typography sx={{ fontSize: "11px", color: "#60A5FA", fontWeight: 700 }}>
                              {t.id} • {t.priority}
                            </Typography>
                            <Typography sx={{ fontSize: "12.5px", fontWeight: 600, color: "#FFFFFF" }} noWrap>
                              {t.title}
                            </Typography>
                          </Box>
                          <Box
                            sx={{
                              px: 1,
                              py: 0.35,
                              borderRadius: "999px",
                              bgcolor: `${t.statusColor}20`,
                              color: t.statusColor,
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
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -10 }}
                      transition={{ duration: 0.25 }}
                      style={{ display: "flex", flexDirection: "column", gap: 14 }}
                    >
                      <Box sx={{ display: "flex", alignItems: "center", gap: 1.25 }}>
                        <Box
                          sx={{
                            width: 36,
                            height: 36,
                            borderRadius: "10px",
                            bgcolor: "rgba(16,185,129,0.14)",
                            color: "#10B981",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                          }}
                        >
                          <Lock size={18} />
                        </Box>
                        <Box>
                          <Typography sx={{ fontSize: "13.5px", fontWeight: 700, color: "#FFFFFF" }}>
                            Zero-Knowledge Encryption Flow
                          </Typography>
                          <Typography sx={{ fontSize: "11.5px", color: "#94A3B8" }}>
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
                            bgcolor: "#182441",
                            border: "1px solid #24314F",
                          }}
                        >
                          <Typography sx={{ fontSize: "12.5px", fontWeight: 700, color: "#34D399" }}>
                            {row.step}
                          </Typography>
                          <Typography sx={{ fontSize: "12px", color: "#CBD5E1", mt: 0.25 }}>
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
          ALL FEATURES SECTION
          ═══════════════════════════════════════════════════════════════════════ */}
      <Box
        id="features"
        sx={{
          position: "relative",
          zIndex: 2,
          maxWidth: 1200,
          mx: "auto",
          px: { xs: 2.5, sm: 4 },
          py: { xs: 7, md: 10 },
          borderTop: "1px solid rgba(30,41,59,0.8)",
        }}
      >
        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 0.2 }}
          variants={fadeUp}
        >
          <Box sx={{ textAlign: "center", maxWidth: 680, mx: "auto", mb: 6 }}>
            <Typography
              sx={{
                fontSize: "12px",
                fontWeight: 800,
                letterSpacing: "0.12em",
                color: "#60A5FA",
                textTransform: "uppercase",
                mb: 1.25,
              }}
            >
              Everything Your Team Needs
            </Typography>
            <Typography
              component="h2"
              sx={{
                fontSize: { xs: "1.9rem", md: "2.5rem" },
                fontWeight: 800,
                letterSpacing: "-0.03em",
                color: "#FFFFFF",
                mb: 1.5,
              }}
            >
              Built for speed, privacy, and team clarity.
            </Typography>
            <Typography sx={{ color: "#94A3B8", fontSize: "15.5px", lineHeight: 1.6 }}>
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
                viewport={{ once: true, amount: 0.15 }}
                custom={idx * 0.06}
                variants={fadeUp}
                whileHover={{ y: -5 }}
                transition={{ duration: 0.2 }}
              >
                <Box
                  sx={{
                    height: "100%",
                    p: 3,
                    borderRadius: "16px",
                    bgcolor: "#111C33",
                    border: "1px solid #1E293B",
                    display: "flex",
                    flexDirection: "column",
                    gap: 1.75,
                    transition: "border-color 0.2s ease, box-shadow 0.2s ease",
                    "&:hover": {
                      borderColor: "#334155",
                      boxShadow: "0 18px 36px -14px rgba(0,0,0,0.6)",
                    },
                  }}
                >
                  <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                    <Box
                      sx={{
                        width: 42,
                        height: 42,
                        borderRadius: "11px",
                        bgcolor: `${f.accent}1A`,
                        border: `1px solid ${f.accent}40`,
                        color: f.accent,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                    >
                      <Icon size={20} />
                    </Box>
                    <Box
                      sx={{
                        px: 1.1,
                        py: 0.35,
                        borderRadius: "999px",
                        bgcolor: "#182441",
                        border: "1px solid #24314F",
                        color: "#94A3B8",
                        fontSize: "11px",
                        fontWeight: 700,
                      }}
                    >
                      {f.badge}
                    </Box>
                  </Box>

                  <Box>
                    <Typography sx={{ fontWeight: 700, fontSize: "16px", color: "#FFFFFF", mb: 0.75 }}>
                      {f.title}
                    </Typography>
                    <Typography sx={{ fontSize: "13.5px", color: "#94A3B8", lineHeight: 1.6 }}>
                      {f.desc}
                    </Typography>
                  </Box>
                </Box>
              </motion.div>
            );
          })}
        </Box>
      </Box>

      {/* ═══════════════════════════════════════════════════════════════════════
          SECURITY & WORKSPACE HIGHLIGHTS
          ═══════════════════════════════════════════════════════════════════════ */}
      <Box
        id="security"
        sx={{
          position: "relative",
          zIndex: 2,
          maxWidth: 1200,
          mx: "auto",
          px: { xs: 2.5, sm: 4 },
          py: { xs: 6, md: 8 },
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
              p: { xs: 3, md: 5 },
              borderRadius: "20px",
              bgcolor: "#111C33",
              border: "1px solid #1E293B",
              display: "grid",
              gridTemplateColumns: { xs: "1fr", md: "1.1fr 0.9fr" },
              gap: 4,
              alignItems: "center",
            }}
          >
            <Box>
              <Box sx={{ display: "inline-flex", alignItems: "center", gap: 1, color: "#34D399", mb: 1.5 }}>
                <Shield size={16} />
                <Typography sx={{ fontSize: "12px", fontWeight: 800, letterSpacing: "0.08em", textTransform: "uppercase" }}>
                  Enterprise-Grade Isolation
                </Typography>
              </Box>
              <Typography sx={{ fontSize: { xs: "1.6rem", md: "2.1rem" }, fontWeight: 800, color: "#FFFFFF", letterSpacing: "-0.025em", mb: 1.5 }}>
                Your conversations stay private. Your teams stay organized.
              </Typography>
              <Typography sx={{ color: "#94A3B8", fontSize: "14.5px", lineHeight: 1.65, mb: 3 }}>
                Each organization has isolated SignalR groups, role-based access policies, member suspension controls, custom themes, and secure OTP password recovery backed by Redis.
              </Typography>

              <Box sx={{ display: "grid", gridTemplateColumns: "repeat(2, 1fr)", gap: 1.75 }}>
                {[
                  { icon: Bell, text: "Redis Pub/Sub Notifications" },
                  { icon: FileText, text: "25 MB Encrypted Attachments" },
                  { icon: Palette, text: "Custom Workspace Themes" },
                  { icon: Users, text: "Owner, Admin & Member Roles" },
                ].map((item) => {
                  const Icon = item.icon;
                  return (
                    <Box key={item.text} sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                      <Icon size={15} color="#60A5FA" />
                      <Typography sx={{ fontSize: "13px", fontWeight: 600, color: "#E2E8F0" }}>
                        {item.text}
                      </Typography>
                    </Box>
                  );
                })}
              </Box>
            </Box>

            <Box sx={{ display: "flex", flexDirection: "column", gap: 1.5 }}>
              {[
                { label: "Authentication", value: "JWT Bearer + Google OAuth 2.0" },
                { label: "Encryption Engine", value: "Libsodium Client-Side Keys" },
                { label: "Realtime Transport", value: "SignalR WebSockets + Redis Backplane" },
                { label: "Calling Infrastructure", value: "Peer-to-Peer WebRTC + Metered TURN" },
              ].map((spec) => (
                <Box
                  key={spec.label}
                  sx={{
                    p: 2,
                    borderRadius: "12px",
                    bgcolor: "#0E172A",
                    border: "1px solid #1E293B",
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    gap: 2,
                  }}
                >
                  <Typography sx={{ fontSize: "12.5px", color: "#94A3B8", fontWeight: 600 }}>
                    {spec.label}
                  </Typography>
                  <Typography sx={{ fontSize: "12.5px", color: "#FFFFFF", fontWeight: 700, textAlign: "right" }}>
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
          position: "relative",
          zIndex: 2,
          maxWidth: 1200,
          mx: "auto",
          px: { xs: 2.5, sm: 4 },
          py: { xs: 6, md: 9 },
        }}
      >
        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 0.2 }}
          variants={fadeUp}
        >
          <Box sx={{ textAlign: "center", maxWidth: 620, mx: "auto", mb: 5 }}>
            <Typography
              sx={{
                fontSize: "12px",
                fontWeight: 800,
                letterSpacing: "0.12em",
                color: "#60A5FA",
                textTransform: "uppercase",
                mb: 1,
              }}
            >
              Get Live in Under a Minute
            </Typography>
            <Typography sx={{ fontSize: { xs: "1.8rem", md: "2.25rem" }, fontWeight: 800, color: "#FFFFFF", letterSpacing: "-0.025em" }}>
              From sign up to your team workspace in 3 steps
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
                viewport={{ once: true, amount: 0.2 }}
                custom={idx * 0.08}
                variants={fadeUp}
              >
                <Box
                  sx={{
                    height: "100%",
                    p: 3,
                    borderRadius: "16px",
                    bgcolor: "#111C33",
                    border: "1px solid #1E293B",
                  }}
                >
                  <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", mb: 2 }}>
                    <Typography sx={{ fontSize: "24px", fontWeight: 900, color: "#2563EB" }}>
                      {w.step}
                    </Typography>
                    <Box
                      sx={{
                        width: 36,
                        height: 36,
                        borderRadius: "10px",
                        bgcolor: "#182441",
                        color: "#60A5FA",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                      }}
                    >
                      <Icon size={18} />
                    </Box>
                  </Box>
                  <Typography sx={{ fontWeight: 700, fontSize: "16px", color: "#FFFFFF", mb: 0.75 }}>
                    {w.title}
                  </Typography>
                  <Typography sx={{ fontSize: "13.5px", color: "#94A3B8", lineHeight: 1.6 }}>
                    {w.desc}
                  </Typography>
                </Box>
              </motion.div>
            );
          })}
        </Box>
      </Box>

      {/* ═══════════════════════════════════════════════════════════════════════
          FINAL CTA & FOOTER
          ═══════════════════════════════════════════════════════════════════════ */}
      <Box
        sx={{
          position: "relative",
          zIndex: 2,
          maxWidth: 1200,
          mx: "auto",
          px: { xs: 2.5, sm: 4 },
          pb: 7,
        }}
      >
        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={{ once: true, amount: 0.25 }}
          variants={fadeUp}
        >
          <Box
            sx={{
              p: { xs: 4, md: 6 },
              borderRadius: "22px",
              bgcolor: "#111C33",
              border: "1px solid #24314F",
              textAlign: "center",
              boxShadow: "0 24px 60px -16px rgba(0,0,0,0.6)",
            }}
          >
            <Typography
              sx={{
                fontSize: { xs: "1.8rem", md: "2.4rem" },
                fontWeight: 900,
                letterSpacing: "-0.03em",
                color: "#FFFFFF",
                mb: 1.25,
              }}
            >
              Bring your team into PingMe today.
            </Typography>
            <Typography sx={{ color: "#94A3B8", fontSize: "15px", maxWidth: 540, mx: "auto", mb: 3.5 }}>
              Sign up to create or join your workspace, or sign in to jump straight back into your active conversations.
            </Typography>
            <Box sx={{ display: "flex", justifyContent: "center", flexWrap: "wrap", gap: 1.5 }}>
              <motion.div whileHover={{ scale: 1.03 }} whileTap={{ scale: 0.97 }}>
                <Button
                  variant="contained"
                  size="large"
                  onClick={onGetStarted}
                  endIcon={<ArrowRight size={17} />}
                  sx={{
                    bgcolor: "#2563EB",
                    color: "#FFFFFF",
                    fontWeight: 700,
                    fontSize: "15px",
                    textTransform: "none",
                    px: 3.5,
                    py: 1.35,
                    borderRadius: "10px",
                    "&:hover": { bgcolor: "#1D4ED8" },
                  }}
                >
                  Get Started Free
                </Button>
              </motion.div>
              <Button
                variant="outlined"
                size="large"
                onClick={onSignIn}
                sx={{
                  color: "#E2E8F0",
                  borderColor: "#334155",
                  fontWeight: 700,
                  fontSize: "15px",
                  textTransform: "none",
                  px: 3,
                  py: 1.35,
                  borderRadius: "10px",
                  "&:hover": { borderColor: "#64748B", bgcolor: "#182441" },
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
            borderTop: "1px solid #1E293B",
            display: "flex",
            flexWrap: "wrap",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 2,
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

