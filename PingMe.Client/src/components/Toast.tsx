import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { AlertCircle, AlertTriangle, CheckCircle2, Info, X } from "lucide-react";
import {
  subscribeNotifications,
  type AppNotification,
  type NotificationSeverity,
} from "../lib/errorHandler";

interface Props {
  msg: string;
  onDone: () => void;
  durationMs?: number;
}

/**
 * Legacy single-toast component kept for backward compatibility.
 */
export function Toast({ msg, onDone, durationMs = 3500 }: Props) {
  useEffect(() => {
    const t = setTimeout(onDone, durationMs);
    return () => clearTimeout(t);
  }, [onDone, durationMs]);

  return (
    <div className="toast-container" role="status" aria-live="polite">
      <div className="toast">
        <div className="toast-icon">
          <Info size={16} />
        </div>
        <div className="toast-msg">{msg}</div>
        <button
          className="toast-close"
          onClick={onDone}
          aria-label="Dismiss notification"
        >
          ×
        </button>
      </div>
    </div>
  );
}

const SEVERITY_STYLES: Record<
  NotificationSeverity,
  {
    bg: string;
    border: string;
    badgeBg: string;
    badgeBorder: string;
    badgeText: string;
    text: string;
    Icon: typeof Info;
  }
> = {
  error: {
    bg: "#FFFFFF",
    border: "#FECACA",
    badgeBg: "#FEF2F2",
    badgeBorder: "#FCA5A5",
    badgeText: "#DC2626",
    text: "#0F172A",
    Icon: AlertCircle,
  },
  warning: {
    bg: "#FFFFFF",
    border: "#FDE68A",
    badgeBg: "#FFFBEB",
    badgeBorder: "#FCD34D",
    badgeText: "#B45309",
    text: "#0F172A",
    Icon: AlertTriangle,
  },
  success: {
    bg: "#FFFFFF",
    border: "#A7F3D0",
    badgeBg: "#ECFDF5",
    badgeBorder: "#6EE7B7",
    badgeText: "#059669",
    text: "#0F172A",
    Icon: CheckCircle2,
  },
  info: {
    bg: "#FFFFFF",
    border: "#E2E8F0",
    badgeBg: "#EFF6FF",
    badgeBorder: "#BFDBFE",
    badgeText: "#2563EB",
    text: "#0F172A",
    Icon: Info,
  },
};

/**
 * Centralized floating notification & error badge stack rendered once at app root.
 */
export function NotificationCenter() {
  const [items, setItems] = useState<AppNotification[]>([]);

  useEffect(() => {
    const unsub = subscribeNotifications((n) => {
      setItems((prev) => [n, ...prev].slice(0, 4));
      const ttl = n.severity === "error" ? 5000 : 3500;
      setTimeout(() => {
        setItems((prev) => prev.filter((x) => x.id !== n.id));
      }, ttl);
    });
    return unsub;
  }, []);

  if (items.length === 0) return null;

  const errorCount = items.filter((i) => i.severity === "error").length;

  return (
    <div
      role="status"
      aria-live="polite"
      style={{
        position: "fixed",
        top: 16,
        right: 16,
        left: "auto",
        maxWidth: "calc(100vw - 32px)",
        width: 380,
        zIndex: 10000,
        display: "flex",
        flexDirection: "column",
        gap: 8,
        pointerEvents: "none",
      }}
    >
      {errorCount > 1 && (
        <div
          style={{
            display: "flex",
            justifyContent: "flex-end",
            pointerEvents: "auto",
          }}
        >
          <button
            onClick={() => setItems([])}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 6,
              padding: "4px 10px",
              borderRadius: 999,
              backgroundColor: "#FEF2F2",
              border: "1px solid #FECACA",
              color: "#DC2626",
              fontSize: 11.5,
              fontWeight: 700,
              cursor: "pointer",
              boxShadow: "0 4px 12px rgba(15,23,42,0.08)",
            }}
          >
            <span>{errorCount} issues</span>
            <span>• Clear all</span>
          </button>
        </div>
      )}

      <AnimatePresence initial={false}>
        {items.map((item) => {
          const style = SEVERITY_STYLES[item.severity];
          const Icon = style.Icon;
          return (
            <motion.div
              key={item.id}
              initial={{ opacity: 0, y: -12, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -8, scale: 0.96 }}
              transition={{ duration: 0.2 }}
              style={{
                pointerEvents: "auto",
                display: "flex",
                alignItems: "flex-start",
                gap: 10,
                padding: "12px 14px",
                backgroundColor: style.bg,
                border: `1px solid ${style.border}`,
                borderRadius: 12,
                boxShadow: "0 12px 28px -6px rgba(15,23,42,0.14)",
                color: style.text,
              }}
            >
              <span
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 4,
                  padding: "2px 8px",
                  borderRadius: 999,
                  backgroundColor: style.badgeBg,
                  border: `1px solid ${style.badgeBorder}`,
                  color: style.badgeText,
                  fontSize: 11,
                  fontWeight: 800,
                  flexShrink: 0,
                  marginTop: 1,
                }}
              >
                <Icon size={12} />
                {item.badgeLabel}
              </span>

              <div
                style={{
                  flex: 1,
                  minWidth: 0,
                  fontSize: 13,
                  fontWeight: 500,
                  lineHeight: 1.45,
                  color: style.text,
                  wordBreak: "break-word",
                }}
              >
                {item.message}
              </div>

              <button
                onClick={() =>
                  setItems((prev) => prev.filter((x) => x.id !== item.id))
                }
                aria-label="Dismiss notification"
                style={{
                  background: "none",
                  border: "none",
                  color: "#64748B",
                  cursor: "pointer",
                  padding: 2,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  flexShrink: 0,
                }}
              >
                <X size={15} />
              </button>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}
