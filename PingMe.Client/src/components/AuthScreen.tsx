import { useEffect, useRef, useState } from "react";
import { api } from "../lib/api";
import type { AuthResult } from "../lib/api";
import { initSodium, deriveIdentityKeyPair } from "../lib/crypto";
import { notifyError, notifyToast, sanitizeErrorMessage } from "../lib/errorHandler";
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
  Eye,
  EyeOff,
  Check,
  Clock,
  Lock,
  Mail,
  User,
  Hash,
  KeyRound,
  CheckCircle2,
  ArrowLeft,
  X,
  RefreshCw,
} from "lucide-react";

const TextFieldAny = TextField as any;

interface Props {
  onAuth: (a: AuthResult, privateKey: string | null, email: string, isSignUp?: boolean) => void;
  themeKey?: string;
  onSelectTheme?: (key: any) => void;
  hasPendingInvite?: boolean;
  initialTab?: "login" | "register";
  onBackToLanding?: () => void;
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

export function AuthScreen({
  onAuth,
  hasPendingInvite,
  initialTab = "login",
  onBackToLanding,
}: Props) {
  const [tab, setTab] = useState<"login" | "register">(initialTab);

  useEffect(() => {
    setTab(initialTab);
    setErr("");
  }, [initialTab]);

  const [form, setForm] = useState({
    username: "",
    email: localStorage.getItem("pingme.rememberEmail") || "",
    password: "",
    confirmPassword: "",
  });
  const [rememberMe, setRememberMe] = useState(!!localStorage.getItem("pingme.rememberEmail"));
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  // Forgot password state (1 = Email, 2 = Verify OTP, 3 = Reset Password, 4 = Success)
  const [forgotOpen, setForgotOpen] = useState(false);
  const [forgotStep, setForgotStep] = useState<1 | 2 | 3 | 4>(1);
  const [forgotEmail, setForgotEmail] = useState("");
  const [forgotOtp, setForgotOtp] = useState("");
  const [forgotResetToken, setForgotResetToken] = useState("");
  const [forgotNewPassword, setForgotNewPassword] = useState("");
  const [forgotConfirmPassword, setForgotConfirmPassword] = useState("");
  const [forgotShowNewPassword, setForgotShowNewPassword] = useState(false);
  const [forgotShowConfirmPassword, setForgotShowConfirmPassword] = useState(false);
  const [forgotLoading, setForgotLoading] = useState(false);
  const [forgotErr, setForgotErr] = useState("");
  const [forgotSuccess, setForgotSuccess] = useState("");
  const [resendCooldown, setResendCooldown] = useState(0);
  const [otpTimeRemaining, setOtpTimeRemaining] = useState(600);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = setInterval(() => {
      setResendCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [resendCooldown]);

  useEffect(() => {
    if (forgotStep !== 2 || otpTimeRemaining <= 0) return;
    const timer = setInterval(() => {
      setOtpTimeRemaining((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [forgotStep, otpTimeRemaining]);

  const formatCountdown = (totalSec: number) => {
    const mins = Math.floor(totalSec / 60);
    const secs = totalSec % 60;
    return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  };

  const pwdCriteria = {
    length: forgotNewPassword.length >= 8,
    upper: /[A-Z]/.test(forgotNewPassword),
    lower: /[a-z]/.test(forgotNewPassword),
    number: /[0-9]/.test(forgotNewPassword),
    special: /[!@#$%^&*(),.?":{}|<>\-_=+]/.test(forgotNewPassword),
    match: forgotNewPassword.length > 0 && forgotNewPassword === forgotConfirmPassword,
  };
  const passedCriteriaCount = [
    pwdCriteria.length,
    pwdCriteria.upper,
    pwdCriteria.lower,
    pwdCriteria.number,
    pwdCriteria.special,
  ].filter(Boolean).length;

  const strengthLevel =
    passedCriteriaCount <= 2 ? "Weak" : passedCriteriaCount <= 4 ? "Medium" : "Strong";
  const strengthColor =
    passedCriteriaCount <= 2 ? "#EF4444" : passedCriteriaCount <= 4 ? "#F59E0B" : "#10B981";
  const isPasswordValid =
    pwdCriteria.length &&
    pwdCriteria.upper &&
    pwdCriteria.lower &&
    pwdCriteria.number &&
    pwdCriteria.special &&
    pwdCriteria.match;

  const handleOpenForgot = () => {
    setForgotEmail(form.email.trim());
    setForgotOtp("");
    setForgotResetToken("");
    setForgotNewPassword("");
    setForgotConfirmPassword("");
    setForgotStep(1);
    setForgotErr("");
    setForgotSuccess("");
    setResendCooldown(0);
    setOtpTimeRemaining(600);
    setForgotOpen(true);
  };

  const handleSendOtp = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const cleanEmail = forgotEmail.trim().toLowerCase();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setForgotErr("Please enter a valid email address.");
      return;
    }
    setForgotLoading(true);
    setForgotErr("");
    try {
      await api.forgotPassword(cleanEmail);
      setForgotStep(2);
      setForgotSuccess("If an account exists with this email, a verification code has been sent.");
      setResendCooldown(60);
      setOtpTimeRemaining(600);
    } catch (err: any) {
      setForgotErr(sanitizeErrorMessage(err, "Unable to send verification code. Please try again."));
    } finally {
      setForgotLoading(false);
    }
  };

  const handleResendOtp = async () => {
    if (resendCooldown > 0 || forgotLoading) return;
    const cleanEmail = forgotEmail.trim().toLowerCase();
    if (!cleanEmail) return;

    setForgotLoading(true);
    setForgotErr("");
    try {
      await api.resendResetOtp(cleanEmail);
      setForgotSuccess("A new verification code has been sent to your email.");
      setResendCooldown(60);
      setOtpTimeRemaining(600);
    } catch (err: any) {
      setForgotErr(sanitizeErrorMessage(err, "Unable to resend verification code right now."));
    } finally {
      setForgotLoading(false);
    }
  };

  const handleVerifyOtp = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const cleanOtp = forgotOtp.trim();
    if (!cleanOtp || cleanOtp.length < 4) {
      setForgotErr("Please enter the verification code sent to your email.");
      return;
    }

    setForgotLoading(true);
    setForgotErr("");
    try {
      const res = await api.verifyResetOtp(forgotEmail.trim().toLowerCase(), cleanOtp);
      setForgotResetToken(res.resetToken);
      setForgotStep(3);
      setForgotSuccess("");
    } catch (err: any) {
      setForgotErr(sanitizeErrorMessage(err, "Invalid or expired verification code."));
    } finally {
      setForgotLoading(false);
    }
  };

  const handleResetPassword = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!isPasswordValid) {
      setForgotErr("Please fulfill all password requirements before proceeding.");
      return;
    }

    setForgotLoading(true);
    setForgotErr("");
    try {
      await api.resetPassword(forgotResetToken, forgotNewPassword, forgotConfirmPassword);
      setForgotStep(4);
    } catch (err: any) {
      setForgotErr(sanitizeErrorMessage(err, "Unable to reset password. Please try again."));
    } finally {
      setForgotLoading(false);
    }
  };

  const [err, setErr] = useState("");
  const [loading, setLoading] = useState(false);
  const [googleReady, setGoogleReady] = useState(false);
  const googleBtnRef = useRef<HTMLDivElement>(null);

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

        const btnWidth =
          typeof window !== "undefined"
            ? Math.min(400, Math.max(240, window.innerWidth - 40))
            : 380;

        if (googleBtnRef.current) {
          googleBtnRef.current.innerHTML = "";
          google.accounts.id.renderButton(googleBtnRef.current, {
            theme: "outline",
            size: "large",
            width: btnWidth,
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
      notifyError(e, "Google sign-in could not be completed. Please try again.");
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

        const { publicKey, privateKey } = deriveIdentityKeyPair(cleanEmail, form.password);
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
        } catch (loginErr) {
          notifyError(loginErr, "Invalid email or password. Please check your credentials.");
          setLoading(false);
          return;
        }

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
      notifyError(
        e,
        tab === "register"
          ? "Unable to create your account. That email may already be in use."
          : "Unable to sign in right now. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box
      sx={{
        width: "100%",
        height: "100dvh",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        bgcolor: "#FFFFFF",
        color: "#1D1C1D",
        fontFamily:
          "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
        overflowY: "auto",
        overflowX: "hidden",
      }}
    >
      {/* ── Top Slack-Style Header (Back | Centered Logo | Create Account / Sign In) ── */}
      <Box
        component="header"
        sx={{
          width: "100%",
          maxWidth: 1240,
          mx: "auto",
          px: { xs: 2, sm: 4 },
          pt: { xs: 2.5, sm: 4 },
          pb: 1,
          display: "grid",
          gridTemplateColumns: "1fr auto 1fr",
          alignItems: "center",
          gap: 1,
        }}
      >
        <Box sx={{ justifySelf: "start" }}>
          {onBackToLanding && (
            <Button
              variant="text"
              size="small"
              startIcon={<ArrowLeft size={15} />}
              onClick={onBackToLanding}
              sx={{
                textTransform: "none",
                color: "#616061",
                fontWeight: 600,
                fontSize: "13px",
                p: 0,
                minWidth: "auto",
                "&:hover": { color: "#1D1C1D", bgcolor: "transparent" },
              }}
            >
              <Box component="span" sx={{ display: { xs: "none", sm: "inline" } }}>
                Back to overview
              </Box>
              <Box component="span" sx={{ display: { xs: "inline", sm: "none" } }}>
                Back
              </Box>
            </Button>
          )}
        </Box>

        {/* Centered PingMe Brand Mark */}
        <Box sx={{ display: "flex", alignItems: "center", gap: 1.1, justifySelf: "center" }}>
          <Box
            sx={{
              position: "relative",
              width: 32,
              height: 32,
              borderRadius: "8px",
              bgcolor: "#0F172A",
              color: "#FFFFFF",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontWeight: 900,
              fontSize: "16px",
              flexShrink: 0,
            }}
          >
            P
            <Box
              sx={{
                position: "absolute",
                bottom: -2,
                right: -2,
                width: 9,
                height: 9,
                borderRadius: "50%",
                bgcolor: "#10B981",
                border: "2px solid #FFFFFF",
              }}
            />
          </Box>
          <Typography
            sx={{
              fontWeight: 900,
              fontSize: { xs: "19px", sm: "22px" },
              letterSpacing: "-0.03em",
              color: "#0F172A",
            }}
          >
            PingMe
          </Typography>
        </Box>

        {/* Top-Right Account Toggle */}
        <Box sx={{ justifySelf: "end", textAlign: "right" }}>
          <Typography sx={{ fontSize: "12px", color: "#616061", display: { xs: "none", sm: "block" } }}>
            {tab === "login" ? "New to PingMe?" : "Already using PingMe?"}
          </Typography>
          <Typography
            onClick={() => {
              setTab(tab === "login" ? "register" : "login");
              setErr("");
            }}
            sx={{
              fontSize: { xs: "12.5px", sm: "13px" },
              fontWeight: 700,
              color: "#2563EB",
              cursor: "pointer",
              "&:hover": { textDecoration: "underline" },
            }}
          >
            {tab === "login" ? "Create an account" : "Sign in"}
          </Typography>
        </Box>
      </Box>

      {/* ── Centered Form Container (Slack Auth Layout) ── */}
      <Box
        sx={{
          width: "100%",
          maxWidth: 420,
          mx: "auto",
          px: { xs: 2.5, sm: 0 },
          py: { xs: 3, sm: 4 },
          my: "auto",
          display: "flex",
          flexDirection: "column",
        }}
      >
        {/* Headline */}
        <Box sx={{ textAlign: "center", mb: 3 }}>
          <Typography
            component="h1"
            sx={{
              fontWeight: 900,
              letterSpacing: "-0.03em",
              color: "#1D1C1D",
              fontSize: { xs: "1.75rem", sm: "2.25rem" },
              lineHeight: 1.15,
              mb: 1,
            }}
          >
            {tab === "login" ? "Enter your email to sign in" : "Create your PingMe account"}
          </Typography>
          <Typography sx={{ color: "#454245", fontSize: { xs: "14px", sm: "15px" }, lineHeight: 1.5 }}>
            {tab === "login"
              ? "Or choose another way to sign in."
              : "Set up your account to create or join a workspace."}
          </Typography>
        </Box>

        {hasPendingInvite && (
          <Alert
            severity="info"
            sx={{
              mb: 2.5,
              borderRadius: "8px",
              fontSize: "13px",
              bgcolor: "#EFF6FF",
              border: "1px solid #BFDBFE",
              color: "#1E3A8A",
              "& .MuiAlert-icon": { color: "#2563EB" },
            }}
          >
            <strong>Workspace Invitation:</strong> Sign in or create an account below to accept your invite.
          </Alert>
        )}

        {/* Form */}
        <Box
          component="form"
          onSubmit={submit}
          sx={{
            display: "flex",
            flexDirection: "column",
            gap: 1.75,
          }}
        >
          {tab === "register" && (
            <TextFieldAny
              placeholder="Full name"
              value={form.username}
              onChange={(e: any) => setForm((f) => ({ ...f, username: e.target.value }))}
              fullWidth
              autoComplete="name"
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <User size={16} color="#616061" />
                  </InputAdornment>
                ),
              }}
              sx={{
                "& .MuiOutlinedInput-root": {
                  borderRadius: "8px",
                  bgcolor: "#FFFFFF",
                  color: "#1D1C1D",
                  fontSize: "15px",
                  "& fieldset": { borderColor: "#868686" },
                  "&:hover fieldset": { borderColor: "#1D1C1D" },
                  "&.Mui-focused fieldset": { borderColor: "#1264A3", borderWidth: "1.5px" },
                  "&.Mui-focused": { boxShadow: "0 0 0 4px rgba(18,100,163,0.16)" },
                },
              }}
            />
          )}

          <TextFieldAny
            placeholder="name@work-email.com"
            type="email"
            value={form.email}
            onChange={(e: any) => setForm((f) => ({ ...f, email: e.target.value }))}
            fullWidth
            autoComplete="email"
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <Mail size={16} color="#616061" />
                </InputAdornment>
              ),
            }}
            sx={{
              "& .MuiOutlinedInput-root": {
                borderRadius: "8px",
                bgcolor: "#FFFFFF",
                color: "#1D1C1D",
                fontSize: "15px",
                "& fieldset": { borderColor: "#868686" },
                "&:hover fieldset": { borderColor: "#1D1C1D" },
                "&.Mui-focused fieldset": { borderColor: "#1264A3", borderWidth: "1.5px" },
                "&.Mui-focused": { boxShadow: "0 0 0 4px rgba(18,100,163,0.16)" },
              },
            }}
          />

          <TextFieldAny
            placeholder={
              tab === "register" ? "Password (min. 6 characters)" : "Enter your password"
            }
            type={showPassword ? "text" : "password"}
            value={form.password}
            onChange={(e: any) => setForm((f) => ({ ...f, password: e.target.value }))}
            fullWidth
            autoComplete={tab === "register" ? "new-password" : "current-password"}
            InputProps={{
              startAdornment: (
                <InputAdornment position="start">
                  <Lock size={16} color="#616061" />
                </InputAdornment>
              ),
              endAdornment: (
                <InputAdornment position="end">
                  <IconButton
                    size="small"
                    onClick={() => setShowPassword(!showPassword)}
                    edge="end"
                    sx={{ color: "#616061" }}
                  >
                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                  </IconButton>
                </InputAdornment>
              ),
            }}
            sx={{
              "& .MuiOutlinedInput-root": {
                borderRadius: "8px",
                bgcolor: "#FFFFFF",
                color: "#1D1C1D",
                fontSize: "15px",
                "& fieldset": { borderColor: "#868686" },
                "&:hover fieldset": { borderColor: "#1D1C1D" },
                "&.Mui-focused fieldset": { borderColor: "#1264A3", borderWidth: "1.5px" },
                "&.Mui-focused": { boxShadow: "0 0 0 4px rgba(18,100,163,0.16)" },
              },
            }}
          />

          {tab === "register" && (
            <TextFieldAny
              placeholder="Confirm your password"
              type={showConfirmPassword ? "text" : "password"}
              value={form.confirmPassword}
              onChange={(e: any) => setForm((f) => ({ ...f, confirmPassword: e.target.value }))}
              fullWidth
              autoComplete="new-password"
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <Lock size={16} color="#616061" />
                  </InputAdornment>
                ),
                endAdornment: (
                  <InputAdornment position="end">
                    <IconButton
                      size="small"
                      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                      edge="end"
                      sx={{ color: "#616061" }}
                    >
                      {showConfirmPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                    </IconButton>
                  </InputAdornment>
                ),
              }}
              sx={{
                "& .MuiOutlinedInput-root": {
                  borderRadius: "8px",
                  bgcolor: "#FFFFFF",
                  color: "#1D1C1D",
                  fontSize: "15px",
                  "& fieldset": { borderColor: "#868686" },
                  "&:hover fieldset": { borderColor: "#1D1C1D" },
                  "&.Mui-focused fieldset": { borderColor: "#1264A3", borderWidth: "1.5px" },
                  "&.Mui-focused": { boxShadow: "0 0 0 4px rgba(18,100,163,0.16)" },
                },
              }}
            />
          )}

          {tab === "login" && (
            <Box
              sx={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                mt: -0.5,
              }}
            >
              <FormControlLabel
                control={
                  <Checkbox
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    size="small"
                    sx={{
                      color: "#868686",
                      "&.Mui-checked": { color: "#2563EB" },
                      p: 0.5,
                    }}
                  />
                }
                label={
                  <Typography sx={{ color: "#454245", fontSize: "13px" }}>Remember me</Typography>
                }
              />
              <Button
                variant="text"
                size="small"
                onClick={handleOpenForgot}
                sx={{
                  textTransform: "none",
                  color: "#2563EB",
                  fontSize: "13px",
                  fontWeight: 600,
                  p: 0,
                  minWidth: "auto",
                  "&:hover": {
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
                borderRadius: "8px",
                bgcolor: "#FEF2F2",
                color: "#DC2626",
                border: "1px solid #FEE2E2",
                fontSize: "13px",
                py: 0.5,
                "& .MuiAlert-icon": { color: "#DC2626" },
              }}
            >
              {err}
            </Alert>
          )}

          {/* Slack Plum Primary CTA */}
          <Button
            type="submit"
            variant="contained"
            fullWidth
            size="large"
            disabled={loading}
            sx={{
              py: 1.35,
              fontWeight: 700,
              fontSize: "15px",
              borderRadius: "8px",
              textTransform: "none",
              bgcolor: "#0F172A",
              color: "#FFFFFF",
              boxShadow: "none",
              mt: 0.25,
              "&:hover": {
                bgcolor: "#1E293B",
                boxShadow: "none",
              },
              "&.Mui-disabled": { bgcolor: "#94A3B8", color: "#FFFFFF" },
            }}
          >
            {loading ? (
              <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                <CircularProgress size={18} sx={{ color: "#FFFFFF" }} />
                <span>{tab === "login" ? "Signing in…" : "Creating account…"}</span>
              </Box>
            ) : tab === "login" ? (
              "Sign In With Email"
            ) : (
              "Create Account"
            )}
          </Button>
        </Box>

        {/* Divider */}
        <Divider sx={{ my: 2.75, borderColor: "#DDDDDD" }}>
          <Typography
            sx={{
              color: "#616061",
              fontWeight: 600,
              fontSize: "11.5px",
              letterSpacing: "0.06em",
              px: 1.5,
            }}
          >
            {tab === "login" ? "OR SIGN IN WITH" : "OR SIGN UP WITH"}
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
                  notifyToast("Google Sign-In is still loading. Please try again in a moment.", "warning");
                }
              }}
              sx={{
                py: 1.2,
                fontWeight: 700,
                fontSize: "14.5px",
                borderRadius: "8px",
                textTransform: "none",
                borderColor: "#B8B8B8",
                borderWidth: "1.5px",
                color: "#1D1C1D",
                bgcolor: "#FFFFFF",
                boxShadow: "none",
                "&:hover": {
                  bgcolor: "#F8F8FA",
                  borderColor: "#1D1C1D",
                  borderWidth: "1.5px",
                },
              }}
            >
              <GoogleIcon />
              Google
            </Button>
          )}
        </Box>

        {/* Switch Account / Help */}
        <Box sx={{ mt: 3, textAlign: "center" }}>
          <Typography sx={{ color: "#616061", fontSize: "13px" }}>
            {tab === "login" ? "New to PingMe? " : "Already have an account? "}
            <Box
              component="span"
              onClick={() => {
                setTab(tab === "login" ? "register" : "login");
                setErr("");
              }}
              sx={{
                color: "#2563EB",
                fontWeight: 600,
                cursor: "pointer",
                "&:hover": { textDecoration: "underline" },
              }}
            >
              {tab === "login" ? "Create a new account" : "Sign in to your workspace"}
            </Box>
          </Typography>
        </Box>
      </Box>

      {/* ── Minimal Centered Footer ── */}
      <Box
        component="footer"
        sx={{
          width: "100%",
          py: 2.5,
          px: 2,
          textAlign: "center",
        }}
      >
        <Typography sx={{ color: "#696969", fontSize: "12px" }}>
          PingMe • End-to-End Encrypted • Where conversations feel instant.
        </Typography>
      </Box>

      {/* ── Forgot Password Modal ── */}
      <Dialog
        open={forgotOpen}
        onClose={() => !forgotLoading && setForgotOpen(false)}
        slotProps={{
          paper: {
            sx: {
              bgcolor: "#FFFFFF",
              color: "#1D1C1D",
              border: "1px solid #E2E2E6",
              borderRadius: "14px",
              p: { xs: 2.5, sm: 3 },
              maxWidth: 440,
              width: "100%",
              boxShadow: "0 24px 48px -12px rgba(29,28,29,0.22)",
            },
          },
        }}
      >
        <DialogTitle sx={{ p: 0, mb: 2 }}>
          <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
            <Box
              sx={{
                width: 40,
                height: 40,
                borderRadius: "10px",
                bgcolor:
                  forgotStep === 4
                    ? "#ECFDF5"
                    : "#EFF6FF",
                color:
                  forgotStep === 4
                    ? "#059669"
                    : "#2563EB",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                flexShrink: 0,
              }}
            >
              {forgotStep === 4 ? (
                <CheckCircle2 size={22} />
              ) : forgotStep === 3 ? (
                <Lock size={22} />
              ) : (
                <KeyRound size={22} />
              )}
            </Box>
            <Box>
              <Typography sx={{ fontWeight: 800, fontSize: "18px", color: "#1D1C1D", lineHeight: 1.2 }}>
                {forgotStep === 1
                  ? "Forgot Password"
                  : forgotStep === 2
                    ? "Verify OTP"
                    : forgotStep === 3
                      ? "Set New Password"
                      : "Password Reset Successfully"}
              </Typography>
              <Typography sx={{ fontSize: "13px", color: "#616061", mt: 0.25 }}>
                {forgotStep === 1
                  ? "Enter your registered email to receive a 6-digit OTP"
                  : forgotStep === 2
                    ? `Enter the code sent to ${forgotEmail}`
                    : forgotStep === 3
                      ? "Choose a strong, secure new password"
                      : "Your password has been updated"}
              </Typography>
            </Box>
          </Box>
        </DialogTitle>

        <DialogContent sx={{ p: 0, mb: 1 }}>
          {forgotErr && (
            <Alert severity="error" sx={{ mb: 2, borderRadius: "8px", fontSize: "13px" }}>
              {forgotErr}
            </Alert>
          )}

          {forgotSuccess && (
            <Alert severity="success" sx={{ mb: 2, borderRadius: "8px", fontSize: "13px" }}>
              {forgotSuccess}
            </Alert>
          )}

          {/* ── STEP 1: Enter Email ── */}
          {forgotStep === 1 && (
            <Box component="form" onSubmit={handleSendOtp} sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
              <Typography sx={{ color: "#454245", fontSize: "13px", lineHeight: 1.55 }}>
                Enter the email address associated with your PingMe account. We will send you a 6-digit one-time password (OTP) valid for 10 minutes.
              </Typography>

              <TextFieldAny
                fullWidth
                size="small"
                label="Email address"
                type="email"
                required
                value={forgotEmail}
                onChange={(e: any) => setForgotEmail(e.target.value)}
                autoFocus
                placeholder="name@work-email.com"
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <Mail size={16} color="#616061" />
                    </InputAdornment>
                  ),
                }}
                sx={{
                  "& .MuiOutlinedInput-root": {
                    borderRadius: "8px",
                    bgcolor: "#F8F8FA",
                  },
                }}
              />
            </Box>
          )}

          {/* ── STEP 2: Verify OTP ── */}
          {forgotStep === 2 && (
            <Box component="form" onSubmit={handleVerifyOtp} sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
              <Typography sx={{ color: "#454245", fontSize: "13px", lineHeight: 1.55 }}>
                Enter the 6-digit verification code sent to your email.
              </Typography>

              <TextFieldAny
                fullWidth
                size="small"
                label="6-digit OTP code"
                required
                value={forgotOtp}
                onChange={(e: any) => {
                  const val = e.target.value.replace(/\D/g, "").slice(0, 6);
                  setForgotOtp(val);
                }}
                onPaste={(e: any) => {
                  e.preventDefault();
                  const paste = e.clipboardData?.getData("text")?.replace(/\D/g, "").slice(0, 6);
                  if (paste) {
                    setForgotOtp(paste);
                  }
                }}
                autoFocus
                placeholder="123456"
                inputProps={{
                  maxLength: 6,
                  inputMode: "numeric",
                  pattern: "[0-9]*",
                  style: {
                    letterSpacing: "8px",
                    fontWeight: 800,
                    fontSize: "22px",
                    textAlign: "center",
                  },
                }}
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <Hash size={18} color="#616061" />
                    </InputAdornment>
                  ),
                }}
                sx={{
                  "& .MuiOutlinedInput-root": {
                    borderRadius: "8px",
                    bgcolor: "#F8F8FA",
                  },
                }}
              />

              <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", mt: 0.5 }}>
                <Box
                  sx={{
                    display: "flex",
                    alignItems: "center",
                    gap: 0.75,
                    color: otpTimeRemaining < 60 ? "#EF4444" : "#616061",
                  }}
                >
                  <Clock size={14} />
                  <Typography
                    sx={{
                      fontSize: "12.5px",
                      fontWeight: 600,
                      color: otpTimeRemaining < 60 ? "#EF4444" : "#454245",
                    }}
                  >
                    {otpTimeRemaining > 0
                      ? `Code expires in ${formatCountdown(otpTimeRemaining)}`
                      : "Code expired. Please request a new OTP."}
                  </Typography>
                </Box>
                <Typography sx={{ fontSize: "11.5px", color: "#616061" }}>
                  Max 5 attempts
                </Typography>
              </Box>

              <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", bgcolor: "#F8F8FA", p: 1.5, borderRadius: "8px", border: "1px solid #E2E2E6" }}>
                <Typography sx={{ fontSize: "12.5px", color: "#454245" }}>
                  Didn't receive the code?
                </Typography>
                <Button
                  size="small"
                  variant="text"
                  disabled={resendCooldown > 0 || forgotLoading}
                  onClick={handleResendOtp}
                  startIcon={<RefreshCw size={13} />}
                  sx={{
                    textTransform: "none",
                    fontSize: "12px",
                    fontWeight: 600,
                    color: resendCooldown > 0 ? "#94A3B8" : "#1264A3",
                    p: 0,
                    minWidth: "auto",
                  }}
                >
                  {resendCooldown > 0 ? `Resend in ${resendCooldown}s` : "Resend OTP"}
                </Button>
              </Box>
            </Box>
          )}

          {/* ── STEP 3: Reset Password ── */}
          {forgotStep === 3 && (
            <Box component="form" onSubmit={handleResetPassword} sx={{ display: "flex", flexDirection: "column", gap: 2 }}>
              <TextFieldAny
                fullWidth
                size="small"
                label="New password"
                type={forgotShowNewPassword ? "text" : "password"}
                required
                value={forgotNewPassword}
                onChange={(e: any) => setForgotNewPassword(e.target.value)}
                placeholder="Enter new password"
                autoFocus
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <Lock size={16} color="#616061" />
                    </InputAdornment>
                  ),
                  endAdornment: (
                    <InputAdornment position="end">
                      <IconButton
                        size="small"
                        onClick={() => setForgotShowNewPassword((prev) => !prev)}
                        edge="end"
                      >
                        {forgotShowNewPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                      </IconButton>
                    </InputAdornment>
                  ),
                }}
                sx={{
                  "& .MuiOutlinedInput-root": {
                    borderRadius: "8px",
                    bgcolor: "#F8F8FA",
                  },
                }}
              />

              <TextFieldAny
                fullWidth
                size="small"
                label="Confirm new password"
                type={forgotShowConfirmPassword ? "text" : "password"}
                required
                value={forgotConfirmPassword}
                onChange={(e: any) => setForgotConfirmPassword(e.target.value)}
                placeholder="Re-enter new password"
                InputProps={{
                  startAdornment: (
                    <InputAdornment position="start">
                      <Lock size={16} color="#616061" />
                    </InputAdornment>
                  ),
                  endAdornment: (
                    <InputAdornment position="end">
                      <IconButton
                        size="small"
                        onClick={() => setForgotShowConfirmPassword((prev) => !prev)}
                        edge="end"
                      >
                        {forgotShowConfirmPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                      </IconButton>
                    </InputAdornment>
                  ),
                }}
                sx={{
                  "& .MuiOutlinedInput-root": {
                    borderRadius: "8px",
                    bgcolor: "#F8F8FA",
                  },
                }}
              />

              {forgotNewPassword.length > 0 && (
                <Box sx={{ mt: -0.5 }}>
                  <Box sx={{ display: "flex", justifyContent: "space-between", mb: 0.75 }}>
                    <Typography sx={{ fontSize: "12px", color: "#616061", fontWeight: 500 }}>
                      Password Strength
                    </Typography>
                    <Typography sx={{ fontSize: "12px", color: strengthColor, fontWeight: 700 }}>
                      {strengthLevel}
                    </Typography>
                  </Box>
                  <Box sx={{ display: "flex", gap: 0.75, height: 4 }}>
                    {[1, 2, 3, 4, 5].map((idx) => (
                      <Box
                        key={idx}
                        sx={{
                          flex: 1,
                          borderRadius: "2px",
                          bgcolor:
                            idx <= passedCriteriaCount
                              ? strengthColor
                              : "#E2E2E6",
                          transition: "bgcolor 0.2s ease",
                        }}
                      />
                    ))}
                  </Box>
                </Box>
              )}

              <Box sx={{ bgcolor: "#F8F8FA", p: 1.5, borderRadius: "8px", border: "1px solid #E2E2E6" }}>
                <Typography sx={{ fontSize: "12px", fontWeight: 700, color: "#1D1C1D", mb: 1 }}>
                  Password Requirements:
                </Typography>
                <Box sx={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 0.75 }}>
                  {[
                    { label: "8+ characters", ok: pwdCriteria.length },
                    { label: "Uppercase letter", ok: pwdCriteria.upper },
                    { label: "Lowercase letter", ok: pwdCriteria.lower },
                    { label: "Number (0-9)", ok: pwdCriteria.number },
                    { label: "Special character", ok: pwdCriteria.special },
                    { label: "Passwords match", ok: pwdCriteria.match },
                  ].map((req, i) => (
                    <Box key={i} sx={{ display: "flex", alignItems: "center", gap: 0.75 }}>
                      {req.ok ? (
                        <Check size={13} color="#10B981" strokeWidth={3} />
                      ) : (
                        <X size={13} color="#94A3B8" strokeWidth={2.5} />
                      )}
                      <Typography
                        sx={{
                          fontSize: "11.5px",
                          color: req.ok ? "#1D1C1D" : "#616061",
                          fontWeight: req.ok ? 600 : 400,
                        }}
                      >
                        {req.label}
                      </Typography>
                    </Box>
                  ))}
                </Box>
              </Box>
            </Box>
          )}

          {/* ── STEP 4: Success ── */}
          {forgotStep === 4 && (
            <Box sx={{ py: 2, textAlign: "center" }}>
              <Box
                sx={{
                  width: 56,
                  height: 56,
                  borderRadius: "50%",
                  bgcolor: "#ECFDF5",
                  color: "#059669",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  mx: "auto",
                  mb: 2,
                }}
              >
                <CheckCircle2 size={32} />
              </Box>
              <Typography sx={{ fontWeight: 800, fontSize: "17px", color: "#1D1C1D", mb: 0.5 }}>
                Password reset successfully.
              </Typography>
              <Typography sx={{ color: "#454245", fontSize: "14px", lineHeight: 1.6 }}>
                You can now sign in using your new password.
              </Typography>
            </Box>
          )}
        </DialogContent>

        <DialogActions sx={{ p: 0, pt: 1.5, gap: 1 }}>
          {forgotStep === 1 && (
            <>
              <Button
                variant="outlined"
                disabled={forgotLoading}
                onClick={() => setForgotOpen(false)}
                sx={{
                  textTransform: "none",
                  fontWeight: 600,
                  borderRadius: "8px",
                  borderColor: "#CBD5E1",
                  color: "#454245",
                  "&:hover": { borderColor: "#94A3B8", bgcolor: "#F8F8FA" },
                }}
              >
                Cancel
              </Button>
              <Button
                variant="contained"
                disabled={forgotLoading || !forgotEmail.trim()}
                onClick={() => handleSendOtp()}
                sx={{
                  flex: 1,
                  bgcolor: "#0F172A",
                  color: "#FFFFFF",
                  textTransform: "none",
                  fontWeight: 600,
                  borderRadius: "8px",
                  boxShadow: "none",
                  "&:hover": { bgcolor: "#1E293B", boxShadow: "none" },
                }}
              >
                {forgotLoading ? <CircularProgress size={18} color="inherit" /> : "Send OTP"}
              </Button>
            </>
          )}

          {forgotStep === 2 && (
            <>
              <Button
                variant="outlined"
                disabled={forgotLoading}
                onClick={() => {
                  setForgotStep(1);
                  setForgotErr("");
                }}
                startIcon={<ArrowLeft size={14} />}
                sx={{
                  textTransform: "none",
                  fontWeight: 600,
                  borderRadius: "8px",
                  borderColor: "#CBD5E1",
                  color: "#454245",
                  "&:hover": { borderColor: "#94A3B8", bgcolor: "#F8F8FA" },
                }}
              >
                Change Email
              </Button>
              <Button
                variant="contained"
                disabled={forgotLoading || forgotOtp.trim().length < 4}
                onClick={() => handleVerifyOtp()}
                sx={{
                  flex: 1,
                  bgcolor: "#0F172A",
                  color: "#FFFFFF",
                  textTransform: "none",
                  fontWeight: 600,
                  borderRadius: "8px",
                  boxShadow: "none",
                  "&:hover": { bgcolor: "#1E293B", boxShadow: "none" },
                }}
              >
                {forgotLoading ? <CircularProgress size={18} color="inherit" /> : "Verify OTP"}
              </Button>
            </>
          )}

          {forgotStep === 3 && (
            <>
              <Button
                variant="outlined"
                disabled={forgotLoading}
                onClick={() => {
                  setForgotStep(2);
                  setForgotErr("");
                }}
                startIcon={<ArrowLeft size={14} />}
                sx={{
                  textTransform: "none",
                  fontWeight: 600,
                  borderRadius: "8px",
                  borderColor: "#CBD5E1",
                  color: "#454245",
                  "&:hover": { borderColor: "#94A3B8", bgcolor: "#F8F8FA" },
                }}
              >
                Back
              </Button>
              <Button
                variant="contained"
                disabled={forgotLoading || !isPasswordValid}
                onClick={() => handleResetPassword()}
                sx={{
                  flex: 1,
                  bgcolor: "#0F172A",
                  color: "#FFFFFF",
                  textTransform: "none",
                  fontWeight: 600,
                  borderRadius: "8px",
                  boxShadow: "none",
                  "&:hover": { bgcolor: "#1E293B", boxShadow: "none" },
                }}
              >
                {forgotLoading ? <CircularProgress size={18} color="inherit" /> : "Reset Password"}
              </Button>
            </>
          )}

          {forgotStep === 4 && (
            <Button
              variant="contained"
              fullWidth
              onClick={() => {
                setForm((prev) => ({ ...prev, email: forgotEmail, password: "" }));
                setTab("login");
                setForgotOpen(false);
              }}
              sx={{
                bgcolor: "#0F172A",
                color: "#FFFFFF",
                textTransform: "none",
                fontWeight: 600,
                borderRadius: "8px",
                py: 1.2,
                boxShadow: "none",
                "&:hover": { bgcolor: "#1E293B", boxShadow: "none" },
              }}
            >
              Go to Login
            </Button>
          )}
        </DialogActions>
      </Dialog>
    </Box>
  );
}
