import { useEffect, useRef, useState } from "react";
import { api } from "../lib/api";
import type { AuthResult } from "../lib/api";
import { initSodium, deriveIdentityKeyPair } from "../lib/crypto";
import {
  Box,
  Typography,
  Button,
  TextField,
  Divider,
  Alert,
  CircularProgress,
  InputAdornment,
  IconButton,
  Checkbox,
  FormControlLabel,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
} from "@mui/material";
import {
  ShieldCheck,
  Users,
  Bell,
  Eye,
  EyeOff,
  Check,
  CheckCheck,
  Clock,
  Lock,
  Mail,
  User,
  Hash,
  Zap,
} from "lucide-react";

const TextFieldAny = TextField as any;

interface Props {
  onAuth: (a: AuthResult, privateKey: string | null, email: string, isSignUp?: boolean) => void;
  themeKey?: string;
  onSelectTheme?: (key: any) => void;
}

const GOOGLE_CLIENT_ID =
  import.meta.env.VITE_GOOGLE_CLIENT_ID ||
  "YOUR_GOOGLE_CLIENT_ID.apps.googleusercontent.com";

const GoogleIcon = () => (
  <svg width="18" height="18" viewBox="0 0 18 18" style={{ marginRight: 10, flexShrink: 0 }}>
    <path fill="#4285F4" d="M17.64 9.2c0-.637-.057-1.251-.164-1.84H9v3.481h4.844c-.209 1.125-.843 2.078-1.796 2.717v2.258h2.908c1.702-1.567 2.684-3.874 2.684-6.616z" />
    <path fill="#34A853" d="M9 18c2.43 0 4.467-.806 5.956-2.18l-2.908-2.259c-.806.54-1.837.86-3.048.86-2.344 0-4.328-1.584-5.036-3.711H.957v2.332A8.997 8.997 0 0 0 9 18z" />
    <path fill="#FBBC05" d="M3.964 10.71A5.41 5.41 0 0 1 3.682 9c0-.593.102-1.17.282-1.71V4.958H.957A8.996 8.996 0 0 0 0 9c0 1.452.348 2.827.957 4.042l3.007-2.332z" />
    <path fill="#EA4335" d="M9 3.58c1.321 0 2.508.454 3.44 1.345l2.582-2.58C13.463.891 11.426 0 9 0A8.997 8.997 0 0 0 .957 4.958L3.964 7.29C4.672 5.163 6.656 3.58 9 3.58z" />
  </svg>
);

const FEATURES = [
  {
    icon: <Zap size={17} />,
    title: "Real-time messaging",
    desc: "Instant delivery with live presence and typing indicators.",
  },
  {
    icon: <ShieldCheck size={17} />,
    title: "End-to-end encrypted",
    desc: "Client-side key derivation keeps every conversation private.",
  },
  {
    icon: <Users size={17} />,
    title: "Channels & groups",
    desc: "Structured team spaces, threads, and direct messages.",
  },
  {
    icon: <Bell size={17} />,
    title: "Smart notifications",
    desc: "Live availability with intelligent, quiet-by-default alerts.",
  },
];

export function AuthScreen({ onAuth }: Props) {
  const [tab, setTab] = useState<"login" | "register">("login");
  const [form, setForm] = useState({
    username: "",
    email: localStorage.getItem("pingme.rememberEmail") || "",
    password: "",
    confirmPassword: "",
  });
  const [rememberMe, setRememberMe] = useState(!!localStorage.getItem("pingme.rememberEmail"));
  const [showPassword, setShowPassword] = useState(false);
  const [forgotOpen, setForgotOpen] = useState(false);
  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(false);
  const [googleReady, setGoogleReady] = useState(false);
  const googleBtnRef = useRef<HTMLDivElement>(null);

  // Delivery status ticker: 0 = Sending, 1 = Sent, 2 = Delivered, 3 = Read
  const [deliveryStep, setDeliveryStep] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setDeliveryStep((prev) => (prev + 1) % 4);
    }, 2400);
    return () => clearInterval(timer);
  }, []);

  // Initialize Google Identity Services
  useEffect(() => {
    const initGoogle = () => {
      const google = (window as any).google;
      if (!google?.accounts?.id) return false;

      try {
        google.accounts.id.initialize({
          client_id: GOOGLE_CLIENT_ID,
          callback: handleGoogleResponse,
          auto_select: false,
          cancel_on_tap_outside: true,
        });

        if (googleBtnRef.current) {
          googleBtnRef.current.innerHTML = "";
          google.accounts.id.renderButton(googleBtnRef.current, {
            theme: "outline",
            size: "large",
            width: 380,
            text: "continue_with",
            shape: "rectangular",
            logo_alignment: "left",
          });
        }
        setGoogleReady(true);
        return true;
      } catch (e) {
        console.error("Failed to initialize Google Sign-In:", e);
        return false;
      }
    };

    if (!initGoogle()) {
      const interval = setInterval(() => {
        if (initGoogle()) clearInterval(interval);
      }, 300);
      return () => clearInterval(interval);
    }
  }, []);

  const handleGoogleResponse = async (response: any) => {
    if (!response?.credential) {
      setErr("Google sign-in did not return a valid credential.");
      return;
    }

    setErr("");
    setLoading(true);

    try {
      const auth = await api.googleLogin(response.credential);
      onAuth(auth, null, auth.email || "", auth.isNewUser);
    } catch (e: unknown) {
      console.error("Google login failed:", e);
      const msg = e instanceof Error ? e.message : String(e);
      setErr(`Google sign-in failed: ${msg}`);
    } finally {
      setLoading(false);
    }
  };

  const submit = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setErr("");

    const cleanEmail = form.email.trim();
    if (!cleanEmail) {
      setErr("Please enter your email address.");
      return;
    }
    if (!form.password) {
      setErr("Please enter your password.");
      return;
    }

    if (tab === "register") {
      const cleanName = form.username.trim();
      if (!cleanName) {
        setErr("Please enter your full name.");
        return;
      }
      if (form.password.length < 6) {
        setErr("Password must be at least 6 characters long.");
        return;
      }
      if (form.password !== form.confirmPassword) {
        setErr("Passwords do not match. Please verify your password.");
        return;
      }
    }

    setLoading(true);
    try {
      await initSodium();

      if (tab === "register") {
        const auth = await api.register(form.username.trim(), cleanEmail, form.password);

        // Deterministically derive keypair from email + password
        const { publicKey, privateKey } = deriveIdentityKeyPair(cleanEmail, form.password);

        // Publish public key for E2EE
        await api.publishKey(auth.accessToken, publicKey);

        if (rememberMe) {
          localStorage.setItem("pingme.rememberEmail", cleanEmail);
        } else {
          localStorage.removeItem("pingme.rememberEmail");
        }

        onAuth(auth, privateKey, cleanEmail, true);
      } else {
        let auth: AuthResult;
        try {
          auth = await api.login(cleanEmail, form.password);
        } catch {
          setErr("Invalid email or password. Please check your credentials.");
          setLoading(false);
          return;
        }

        // Derive keypair from credentials
        const { publicKey, privateKey } = deriveIdentityKeyPair(cleanEmail, form.password);

        try {
          await api.publishKey(auth.accessToken, publicKey);
        } catch (e) {
          console.warn("publishKey failed (non-fatal):", e);
        }

        if (rememberMe) {
          localStorage.setItem("pingme.rememberEmail", cleanEmail);
        } else {
          localStorage.removeItem("pingme.rememberEmail");
        }

        onAuth(auth, privateKey, cleanEmail, false);
      }
    } catch (e: unknown) {
      console.error("Auth submit error:", e);
      const msg = e instanceof Error ? e.message : String(e);
      setErr(
        tab === "register"
          ? "Registration failed — that email may already be in use."
          : `Login failed: ${msg}`
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box
      sx={{
        width: "100%",
        minHeight: "100vh",
        height: { md: "100vh" },
        display: "flex",
        flexDirection: { xs: "column", md: "row" },
        bgcolor: "#FFFFFF",
        color: "#0F172A",
        fontFamily:
          "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
        overflow: { md: "hidden" },
      }}
    >
      {/* ───────────────────────── ANIMATION KEYFRAMES ───────────────────────── */}
      <style>{`
        @keyframes fadeInUp {
          from { opacity: 0; transform: translateY(14px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        @keyframes fadeIn {
          from { opacity: 0; }
          to   { opacity: 1; }
        }
        @keyframes slideInLeft {
          from { opacity: 0; transform: translateX(-18px); }
          to   { opacity: 1; transform: translateX(0); }
        }
        @keyframes popIn {
          0%   { opacity: 0; transform: scale(0.94) translateY(10px); }
          100% { opacity: 1; transform: scale(1) translateY(0); }
        }
        @keyframes typingBounce {
          0%, 80%, 100% { transform: translateY(0);    opacity: 0.3; }
          40%           { transform: translateY(-4px); opacity: 1;   }
        }
        @keyframes pulseRing {
          0%   { transform: scale(0.85); opacity: 0.75; }
          70%  { transform: scale(2.2);  opacity: 0;    }
          100% { transform: scale(0.85); opacity: 0;    }
        }
        @keyframes floatY {
          0%, 100% { transform: translateY(0); }
          50%      { transform: translateY(-8px); }
        }
        @keyframes tickFade {
          0%   { opacity: 0; transform: translateY(4px); }
          100% { opacity: 1; transform: translateY(0);   }
        }
        @keyframes shimmerLine {
          0%   { transform: translateX(-100%); }
          100% { transform: translateX(220%);  }
        }
        @media (prefers-reduced-motion: reduce) {
          *, *::before, *::after {
            animation-duration: 0.001ms !important;
            animation-iteration-count: 1 !important;
            transition-duration: 0.001ms !important;
          }
        }
      `}</style>

      {/* ═══════════════════════════════════════════════════════════════
          LEFT — DARK PRODUCT PREVIEW
          ═══════════════════════════════════════════════════════════════ */}
      <Box
        sx={{
          flex: { xs: "none", md: "0 0 50%" },
          width: { xs: "100%", md: "50%" },
          height: { md: "100vh" },
          bgcolor: "#0B1220",
          borderRight: { md: "1px solid #1E293B" },
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          p: { xs: 3, sm: 4, md: 5, lg: 6 },
          position: "relative",
          overflow: "hidden",
        }}
      >
        {/* Ambient solid accent orbs (no gradients) */}
        <Box
          sx={{
            position: "absolute",
            top: -140,
            right: -120,
            width: 340,
            height: 340,
            borderRadius: "50%",
            bgcolor: "#0F1E38",
            opacity: 0.55,
            filter: "blur(60px)",
            pointerEvents: "none",
            animation: "floatY 12s ease-in-out infinite",
          }}
        />
        <Box
          sx={{
            position: "absolute",
            bottom: -160,
            left: -140,
            width: 320,
            height: 320,
            borderRadius: "50%",
            bgcolor: "#12233F",
            opacity: 0.5,
            filter: "blur(70px)",
            pointerEvents: "none",
            animation: "floatY 15s ease-in-out infinite",
            animationDelay: "2s",
          }}
        />

        {/* ── Brand bar ── */}
        <Box
          sx={{
            position: "relative",
            zIndex: 2,
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            mb: 4,
            animation: "fadeInUp 0.6s cubic-bezier(0.16,1,0.3,1) both",
          }}
        >
          <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
            <Box
              sx={{
                width: 38,
                height: 38,
                borderRadius: "11px",
                bgcolor: "#FFFFFF",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: "#0B1220",
                fontWeight: 800,
                fontSize: "19px",
                boxShadow: "0 4px 14px rgba(0,0,0,0.35)",
              }}
            >
              P
            </Box>
            <Typography
              sx={{
                fontWeight: 800,
                letterSpacing: "-0.02em",
                color: "#FFFFFF",
                fontSize: "19px",
              }}
            >
              PingMe
            </Typography>
            <Box
              sx={{
                px: 1,
                py: 0.3,
                borderRadius: "6px",
                bgcolor: "#1E293B",
                border: "1px solid #334155",
                color: "#94A3B8",
                fontSize: "10.5px",
                fontWeight: 700,
                letterSpacing: "0.08em",
              }}
            >
              MESSAGING
            </Box>
          </Box>
        </Box>
        {/* ── Headline ── */}
        <Box
          sx={{
            position: "relative",
            zIndex: 2,
            mb: 4,
            animation: "fadeInUp 0.7s cubic-bezier(0.16,1,0.3,1) both",
            animationDelay: "0.08s",
          }}
        >
          <Typography
            sx={{
              fontWeight: 800,
              letterSpacing: "-0.035em",
              lineHeight: 1.12,
              fontSize: { xs: "2rem", sm: "2.4rem", lg: "2.8rem" },
              color: "#FFFFFF",
              mb: 1.5,
            }}
          >
            Where conversations
            feel instant.
          </Typography>
          <Typography
            sx={{
              color: "#94A3B8",
              fontSize: { xs: "14.5px", sm: "15.5px" },
              lineHeight: 1.6,
              maxWidth: 750,
            }}
          >
            Real-time messaging, presence, and secure encrypted collaboration — all brought together in one beautifully fast, modern workspace. Connect with your team, share ideas instantly, stay available when it matters, and keep every conversation private and protected.
          </Typography>
        </Box>

        {/* ── Chat preview card ── */}
        <Box
          sx={{
            position: "relative",
            zIndex: 2,
            width: "100%",
            maxWidth: 750,
            mx: "auto",
            animation: "popIn 0.8s cubic-bezier(0.16,1,0.3,1) both",
            animationDelay: "0.18s",
          }}
        >
          <Box
            sx={{
              bgcolor: "#111C33",
              borderRadius: "16px",
              border: "1px solid #1E293B",
              boxShadow: "0 24px 48px -12px rgba(0,0,0,0.55)",
              overflow: "hidden",
              p: 2.25,
              display: "flex",
              flexDirection: "column",
              gap: 2,
            }}
          >
            {/* Header */}
            <Box
              sx={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                pb: 1.75,
                borderBottom: "1px solid #1E293B",
              }}
            >
              <Box sx={{ display: "flex", alignItems: "center", gap: 1.25 }}>
                <Box
                  sx={{
                    width: 28,
                    height: 28,
                    borderRadius: "8px",
                    bgcolor: "#1E293B",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    color: "#94A3B8",
                  }}
                >
                  <Hash size={15} />
                </Box>
                <Box>
                  <Typography
                    sx={{ fontWeight: 700, fontSize: "13.5px", color: "#FFFFFF", lineHeight: 1.2 }}
                  >
                    product-engineering
                  </Typography>
                  <Typography sx={{ fontSize: "11px", color: "#64748B" }}>
                    18 members • active now
                  </Typography>
                </Box>
              </Box>

              <Box sx={{ display: "flex", alignItems: "center" }}>
                {[
                  { i: "LK", bg: "#334155" },
                  { i: "MR", bg: "#1E40AF" },
                  { i: "+4", bg: "#475569" },
                ].map((a, idx) => (
                  <Box
                    key={a.i}
                    sx={{
                      width: 26,
                      height: 26,
                      borderRadius: "50%",
                      bgcolor: a.bg,
                      color: "#FFFFFF",
                      fontSize: "10px",
                      fontWeight: 700,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      border: "2px solid #111C33",
                      ml: idx === 0 ? 0 : -0.9,
                    }}
                  >
                    {a.i}
                  </Box>
                ))}
              </Box>
            </Box>

            {/* Message 1 — incoming */}
            <Box
              sx={{
                display: "flex",
                alignItems: "flex-start",
                gap: 1.5,
                animation: "slideInLeft 0.6s cubic-bezier(0.16,1,0.3,1) both",
                animationDelay: "0.5s",
              }}
            >
              <Box sx={{ position: "relative", flexShrink: 0 }}>
                <Box
                  sx={{
                    width: 32,
                    height: 32,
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
                    width: 9,
                    height: 9,
                    borderRadius: "50%",
                    bgcolor: "#10B981",
                    border: "2px solid #111C33",
                  }}
                />
              </Box>
              <Box sx={{ flex: 1, minWidth: 0 }}>
                <Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: 0.4 }}>
                  <Typography sx={{ fontWeight: 700, fontSize: "12.5px", color: "#FFFFFF" }}>
                    Maya Rivera
                  </Typography>
                  <Typography sx={{ fontSize: "11px", color: "#64748B" }}>10:42 AM</Typography>
                </Box>
                <Box
                  sx={{
                    p: 1.35,
                    bgcolor: "#182441",
                    border: "1px solid #24314F",
                    borderRadius: "3px 12px 12px 12px",
                    color: "#E2E8F0",
                    fontSize: "13px",
                    lineHeight: 1.5,
                  }}
                >
                  The new low-latency message streaming is live on staging. Everything feels
                  instantaneous!
                </Box>
              </Box>
            </Box>

            {/* Message 2 — outgoing with live delivery state */}
            <Box
              sx={{
                display: "flex",
                flexDirection: "column",
                alignItems: "flex-end",
                gap: 0.6,
                animation: "popIn 0.6s cubic-bezier(0.16,1,0.3,1) both",
                animationDelay: "1.05s",
              }}
            >
              <Box
                sx={{
                  maxWidth: "85%",
                  p: 1.35,
                  bgcolor: "#2563EB",
                  color: "#FFFFFF",
                  borderRadius: "12px 12px 3px 12px",
                  fontSize: "13px",
                  lineHeight: 1.5,
                  boxShadow: "0 6px 18px -6px rgba(37,99,235,0.5)",
                }}
              >
                Awesome work! Client-side decryption and presence sync are all passing tests.
              </Box>

              <Box sx={{ display: "flex", alignItems: "center", gap: 0.75, pr: 0.5 }}>
                <Typography sx={{ fontSize: "11px", color: "#64748B" }}>10:43 AM</Typography>
                <Box
                  key={deliveryStep}
                  sx={{
                    display: "flex",
                    alignItems: "center",
                    gap: 0.4,
                    animation: "tickFade 0.3s ease both",
                  }}
                >
                  {deliveryStep === 0 && (
                    <>
                      <Clock size={12} color="#64748B" />
                      <Typography sx={{ fontSize: "10.5px", color: "#64748B" }}>Sending</Typography>
                    </>
                  )}
                  {deliveryStep === 1 && (
                    <>
                      <Check size={13} color="#94A3B8" />
                      <Typography sx={{ fontSize: "10.5px", color: "#94A3B8" }}>Sent</Typography>
                    </>
                  )}
                  {deliveryStep === 2 && (
                    <>
                      <CheckCheck size={14} color="#94A3B8" />
                      <Typography sx={{ fontSize: "10.5px", color: "#94A3B8" }}>
                        Delivered
                      </Typography>
                    </>
                  )}
                  {deliveryStep === 3 && (
                    <>
                      <CheckCheck size={14} color="#60A5FA" />
                      <Typography
                        sx={{ fontSize: "10.5px", color: "#60A5FA", fontWeight: 600 }}
                      >
                        Read
                      </Typography>
                    </>
                  )}
                </Box>
              </Box>
            </Box>

            {/* Typing indicator */}
            <Box
              sx={{
                display: "flex",
                alignItems: "center",
                gap: 1,
                pt: 0.5,
                animation: "fadeIn 0.6s ease both",
                animationDelay: "1.5s",
              }}
            >
              <Box
                sx={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 1,
                  px: 1.35,
                  py: 0.7,
                  borderRadius: "18px",
                  bgcolor: "#182441",
                  border: "1px solid #24314F",
                }}
              >
                <Box sx={{ display: "flex", alignItems: "center", gap: "3px" }}>
                  {[0, 0.2, 0.4].map((d) => (
                    <Box
                      key={d}
                      sx={{
                        width: 5,
                        height: 5,
                        borderRadius: "50%",
                        bgcolor: "#93C5FD",
                        animation: "typingBounce 1.2s infinite ease-in-out",
                        animationDelay: `${d}s`,
                      }}
                    />
                  ))}
                </Box>
                <Typography sx={{ fontSize: "11.5px", color: "#94A3B8", fontWeight: 500 }}>
                  David Chen is typing…
                </Typography>
              </Box>
            </Box>
          </Box>
        </Box>

        {/* ── Feature grid ── */}
        <Box
          sx={{
            position: "relative",
            zIndex: 2,
            mt: { xs: 4, md: 4 },
            animation: "fadeInUp 0.8s cubic-bezier(0.16,1,0.3,1) both",
            animationDelay: "0.3s",
          }}
        >
          <Box
            sx={{
              display: "grid",
              gridTemplateColumns: { xs: "1fr", sm: "repeat(2, 1fr)" },
              gap: 1.5,
              maxWidth: 750,
              mx: "auto",
            }}
          >
            {FEATURES.map((f, i) => (
              <Box
                key={f.title}
                sx={{
                  p: 1.6,
                  bgcolor: "#111C33",
                  borderRadius: "12px",
                  border: "1px solid #1E293B",
                  display: "flex",
                  alignItems: "flex-start",
                  gap: 1.35,
                  transition: "transform 0.25s ease, border-color 0.25s ease, background-color 0.25s ease",
                  animation: "fadeInUp 0.6s cubic-bezier(0.16,1,0.3,1) both",
                  animationDelay: `${0.35 + i * 0.08}s`,
                  "&:hover": {
                    transform: "translateY(-3px)",
                    borderColor: "#334155",
                    bgcolor: "#132038",
                  },
                }}
              >
                <Box
                  sx={{
                    width: 34,
                    height: 34,
                    borderRadius: "9px",
                    bgcolor: "#1E293B",
                    color: "#60A5FA",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    flexShrink: 0,
                  }}
                >
                  {f.icon}
                </Box>
                <Box>
                  <Typography sx={{ fontWeight: 700, fontSize: "12.5px", color: "#FFFFFF" }}>
                    {f.title}
                  </Typography>
                  <Typography
                    sx={{ fontSize: "11.5px", color: "#94A3B8", lineHeight: 1.45, mt: 0.3 }}
                  >
                    {f.desc}
                  </Typography>
                </Box>
              </Box>
            ))}
          </Box>
        </Box>
      </Box>

      {/* ═══════════════════════════════════════════════════════════════
          RIGHT — AUTH FORM
          ═══════════════════════════════════════════════════════════════ */}
      <Box
        sx={{
          flex: { xs: "none", md: "0 0 50%" },
          width: { xs: "100%", md: "50%" },
          height: { md: "100vh" },
          bgcolor: "#FFFFFF",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          p: { xs: 3, sm: 5, md: 6, lg: 7 },
          overflowY: "auto",
        }}
      >
        <Box
          sx={{
            width: "100%",
            maxWidth: 420,
            display: "flex",
            flexDirection: "column",
          }}
        >
          {/* Header */}
          <Box
            sx={{
              mb: 3,
              animation: "fadeInUp 0.6s cubic-bezier(0.16,1,0.3,1) both",
            }}
          >
            <Box sx={{ display: "flex", alignItems: "center", gap: 1.25, mb: 2.5 }}>
              <Box
                sx={{
                  width: 34,
                  height: 34,
                  borderRadius: "9px",
                  bgcolor: "#0F172A",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  color: "#FFFFFF",
                  fontWeight: 800,
                  fontSize: "17px",
                }}
              >
                P
              </Box>
              <Typography sx={{ fontWeight: 800, fontSize: "16.5px", color: "#0F172A" }}>
                PingMe
              </Typography>
            </Box>

            <Typography
              sx={{
                fontWeight: 800,
                letterSpacing: "-0.03em",
                color: "#0F172A",
                fontSize: { xs: "1.75rem", sm: "2rem" },
                mb: 0.75,
                lineHeight: 1.15,
              }}
            >
              {tab === "login" ? "Welcome back" : "Create your account"}
            </Typography>

            <Typography sx={{ color: "#64748B", fontSize: "14px", lineHeight: 1.5 }}>
              {tab === "login"
                ? "Sign in to continue to your conversations."
                : "Get started with PingMe in just a few seconds."}
            </Typography>
          </Box>

          {/* ── Segmented tab control ── */}
          <Box
            sx={{
              position: "relative",
              display: "flex",
              bgcolor: "#F1F5F9",
              borderRadius: "11px",
              p: 0.5,
              mb: 3,
              animation: "fadeInUp 0.6s cubic-bezier(0.16,1,0.3,1) both",
              animationDelay: "0.06s",
            }}
          >
            <Box
              sx={{
                position: "absolute",
                top: 4,
                bottom: 4,
                left: tab === "login" ? 4 : "50%",
                width: "calc(50% - 4px)",
                bgcolor: "#FFFFFF",
                borderRadius: "8px",
                boxShadow: "0 1px 3px rgba(15,23,42,0.1)",
                transition: "left 0.28s cubic-bezier(0.4,0,0.2,1)",
              }}
            />
            {(["login", "register"] as const).map((t) => (
              <Button
                key={t}
                onClick={() => {
                  setTab(t);
                  setErr("");
                }}
                disableRipple
                sx={{
                  position: "relative",
                  zIndex: 1,
                  flex: 1,
                  py: 0.95,
                  textTransform: "none",
                  fontWeight: 700,
                  fontSize: "13.5px",
                  color: tab === t ? "#0F172A" : "#64748B",
                  bgcolor: "transparent",
                  transition: "color 0.2s ease",
                  "&:hover": { bgcolor: "transparent" },
                }}
              >
                {t === "login" ? "Sign In" : "Sign Up"}
              </Button>
            ))}
          </Box>

          {/* Form */}
          <Box
            component="form"
            onSubmit={submit}
            sx={{
              display: "flex",
              flexDirection: "column",
              gap: 2,
              animation: "fadeInUp 0.6s cubic-bezier(0.16,1,0.3,1) both",
              animationDelay: "0.12s",
            }}
          >
            {tab === "register" && (
              <Box sx={{ animation: "fadeInUp 0.4s ease both" }}>
                <Typography sx={{ color: "#0F172A", fontWeight: 600, mb: 0.75, fontSize: "13px" }}>
                  Full Name
                </Typography>
                <TextFieldAny
                  placeholder="Enter your full name"
                  value={form.username}
                  onChange={(e: any) => setForm((f) => ({ ...f, username: e.target.value }))}
                  fullWidth
                  size="small"
                  autoComplete="name"
                  InputProps={{
                    startAdornment: (
                      <InputAdornment position="start">
                        <User size={16} color="#64748B" />
                      </InputAdornment>
                    ),
                  }}
                  sx={{
                    "& .MuiOutlinedInput-root": {
                      borderRadius: "9px",
                      bgcolor: "#FFFFFF",
                      color: "#0F172A",
                      fontSize: "14px",
                      transition: "box-shadow 0.2s ease",
                      "& fieldset": { borderColor: "#CBD5E1", transition: "border-color 0.2s ease" },
                      "&:hover fieldset": { borderColor: "#94A3B8" },
                      "&.Mui-focused fieldset": { borderColor: "#0F172A", borderWidth: "1.5px" },
                      "&.Mui-focused": { boxShadow: "0 0 0 4px rgba(15,23,42,0.06)" },
                    },
                  }}
                />
              </Box>
            )}

            <Box>
              <Typography sx={{ color: "#0F172A", fontWeight: 600, mb: 0.75, fontSize: "13px" }}>
                Email
              </Typography>
              <TextFieldAny
                placeholder="Enter your email"
                type="email"
                value={form.email}
                onChange={(e: any) => setForm((f) => ({ ...f, email: e.target.value }))}
                fullWidth
                size="small"
                autoComplete="email"
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <Mail size={16} color="#64748B" />
                    </InputAdornment>
                  ),
                }}
                sx={{
                  "& .MuiOutlinedInput-root": {
                    borderRadius: "9px",
                    bgcolor: "#FFFFFF",
                    color: "#0F172A",
                    fontSize: "14px",
                    transition: "box-shadow 0.2s ease",
                    "& fieldset": { borderColor: "#CBD5E1", transition: "border-color 0.2s ease" },
                    "&:hover fieldset": { borderColor: "#94A3B8" },
                    "&.Mui-focused fieldset": { borderColor: "#0F172A", borderWidth: "1.5px" },
                    "&.Mui-focused": { boxShadow: "0 0 0 4px rgba(15,23,42,0.06)" },
                  },
                }}
              />
            </Box>

            <Box>
              <Typography sx={{ color: "#0F172A", fontWeight: 600, mb: 0.75, fontSize: "13px" }}>
                Password
              </Typography>
              <TextFieldAny
                placeholder={
                  tab === "register" ? "Create a password (min. 6 characters)" : "Enter your password"
                }
                type={showPassword ? "text" : "password"}
                value={form.password}
                onChange={(e: any) => setForm((f) => ({ ...f, password: e.target.value }))}
                fullWidth
                size="small"
                autoComplete={tab === "register" ? "new-password" : "current-password"}
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <Lock size={16} color="#64748B" />
                    </InputAdornment>
                  ),
                  endAdornment: (
                    <InputAdornment position="end">
                      <IconButton
                        size="small"
                        onClick={() => setShowPassword(!showPassword)}
                        edge="end"
                        sx={{ color: "#64748B" }}
                      >
                        {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                      </IconButton>
                    </InputAdornment>
                  ),
                }}
                sx={{
                  "& .MuiOutlinedInput-root": {
                    borderRadius: "9px",
                    bgcolor: "#FFFFFF",
                    color: "#0F172A",
                    fontSize: "14px",
                    transition: "box-shadow 0.2s ease",
                    "& fieldset": { borderColor: "#CBD5E1", transition: "border-color 0.2s ease" },
                    "&:hover fieldset": { borderColor: "#94A3B8" },
                    "&.Mui-focused fieldset": { borderColor: "#0F172A", borderWidth: "1.5px" },
                    "&.Mui-focused": { boxShadow: "0 0 0 4px rgba(15,23,42,0.06)" },
                  },
                }}
              />
            </Box>
            {tab === "login" && (
              <Box
                sx={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  mt: -0.25,
                }}
              >
                <FormControlLabel
                  control={
                    <Checkbox
                      checked={rememberMe}
                      onChange={(e) => setRememberMe(e.target.checked)}
                      size="small"
                      sx={{
                        color: "#94A3B8",
                        "&.Mui-checked": { color: "#0F172A" },
                        p: 0.5,
                      }}
                    />
                  }
                  label={
                    <Typography sx={{ color: "#475569", fontSize: "13px" }}>Remember me</Typography>
                  }
                />
                <Button
                  variant="text"
                  size="small"
                  onClick={() => setForgotOpen(true)}
                  sx={{
                    textTransform: "none",
                    color: "#0F172A",
                    fontSize: "13px",
                    fontWeight: 600,
                    p: 0,
                    minWidth: "auto",
                    "&:hover": {
                      color: "#2563EB",
                      textDecoration: "underline",
                      bgcolor: "transparent",
                    },
                  }}
                >
                  Forgot password?
                </Button>
              </Box>
            )}

            {err && (
              <Alert
                severity="error"
                sx={{
                  borderRadius: "9px",
                  bgcolor: "#FEF2F2",
                  color: "#DC2626",
                  border: "1px solid #FEE2E2",
                  fontSize: "13px",
                  py: 0.5,
                  animation: "fadeInUp 0.3s ease both",
                  "& .MuiAlert-icon": { color: "#DC2626" },
                }}
              >
                {err}
              </Alert>
            )}

            {/* Primary action */}
            <Button
              type="submit"
              variant="contained"
              fullWidth
              size="large"
              disabled={loading}
              sx={{
                position: "relative",
                overflow: "hidden",
                py: 1.35,
                fontWeight: 700,
                fontSize: "14.5px",
                borderRadius: "9px",
                textTransform: "none",
                bgcolor: "#0F172A",
                color: "#FFFFFF",
                boxShadow: "none",
                mt: 0.5,
                transition: "background-color 0.18s ease, transform 0.12s ease, box-shadow 0.18s ease",
                "&:hover": {
                  bgcolor: "#1E293B",
                  boxShadow: "0 6px 18px -6px rgba(15,23,42,0.45)",
                },
                "&:active": { transform: "scale(0.985)" },
                "&.Mui-disabled": { bgcolor: "#94A3B8", color: "#F1F5F9" },
              }}
            >
              {loading ? (
                <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                  <CircularProgress size={18} sx={{ color: "#FFFFFF" }} />
                  <span>{tab === "login" ? "Signing in…" : "Creating account…"}</span>
                </Box>
              ) : tab === "login" ? (
                "Sign In"
              ) : (
                "Create Account"
              )}
            </Button>
          </Box>

          {/* Divider */}
          <Divider sx={{ my: 2.75, borderColor: "#E2E8F0" }}>
            <Typography
              sx={{
                color: "#94A3B8",
                fontWeight: 600,
                fontSize: "11px",
                letterSpacing: "0.1em",
                px: 1.5,
              }}
            >
              OR
            </Typography>
          </Divider>

          {/* Google */}
          <Box sx={{ display: "flex", flexDirection: "column", alignItems: "center", width: "100%" }}>
            <div
              ref={googleBtnRef}
              style={{
                width: "100%",
                display: googleReady ? "flex" : "none",
                justifyContent: "center",
                minHeight: 44,
              }}
            />
            {!googleReady && (
              <Button
                variant="outlined"
                fullWidth
                size="large"
                onClick={() => {
                  const google = (window as any).google;
                  if (google?.accounts?.id) {
                    google.accounts.id.prompt();
                  } else {
                    setErr("Google Single Sign-On is loading. Please try again.");
                  }
                }}
                sx={{
                  py: 1.25,
                  fontWeight: 600,
                  fontSize: "14px",
                  borderRadius: "9px",
                  textTransform: "none",
                  borderColor: "#E2E8F0",
                  color: "#0F172A",
                  bgcolor: "#FFFFFF",
                  boxShadow: "0 1px 2px rgba(15,23,42,0.04)",
                  transition: "background-color 0.15s ease, border-color 0.15s ease, transform 0.12s ease",
                  "&:hover": {
                    bgcolor: "#F8FAFC",
                    borderColor: "#CBD5E1",
                  },
                  "&:active": { transform: "scale(0.99)" },
                }}
              >
                <GoogleIcon />
                Continue with Google
              </Button>
            )}
          </Box>

          {/* Legal */}
          <Box sx={{ mt: 4, textAlign: "center" }}>
            <Typography sx={{ color: "#94A3B8", fontSize: "12px", lineHeight: 1.55 }}>
              By continuing, you agree to PingMe's{" "}
              <Box component="span" sx={{ color: "#64748B", fontWeight: 600 }}>
                Terms of Service
              </Box>{" "}
              and{" "}
              <Box component="span" sx={{ color: "#64748B", fontWeight: 600 }}>
                Privacy Policy
              </Box>
              .
            </Typography>
          </Box>
        </Box>
      </Box>

      {/* ── Forgot Password Modal ── */}
      <Dialog
        open={forgotOpen}
        onClose={() => setForgotOpen(false)}
        slotProps={{
          paper: {
            sx: {
              bgcolor: "#FFFFFF",
              color: "#0F172A",
              border: "1px solid #E2E8F0",
              borderRadius: "14px",
              p: 1,
              maxWidth: 440,
              boxShadow: "0 24px 48px -12px rgba(15,23,42,0.22)",
              animation: "popIn 0.28s cubic-bezier(0.16,1,0.3,1) both",
            },
          },
        }}
      >
        <DialogTitle sx={{ fontWeight: 800, fontSize: "18px", color: "#0F172A" }}>
          Reset Password
        </DialogTitle>
        <DialogContent>
          <Typography sx={{ color: "#475569", fontSize: "14px", lineHeight: 1.65 }}>
            PingMe uses zero-knowledge end-to-end encryption with cryptographic keys derived
            directly on your local device.
          </Typography>
          <Typography
            sx={{ color: "#0F172A", mt: 1.75, fontSize: "14px", lineHeight: 1.65, fontWeight: 500 }}
          >
            To recover access or generate a new keypair, please contact your workspace
            administrator, or register a new account with your organization.
          </Typography>
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button
            variant="contained"
            onClick={() => setForgotOpen(false)}
            sx={{
              bgcolor: "#0F172A",
              color: "#FFFFFF",
              textTransform: "none",
              fontWeight: 600,
              borderRadius: "8px",
              boxShadow: "none",
              "&:hover": { bgcolor: "#1E293B", boxShadow: "none" },
            }}
          >
            Got it
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}