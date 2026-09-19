import { useState } from "react";
import {
  Box,
  Typography,
  IconButton,
  Popover,
  ButtonBase,
  Tooltip,
} from "@mui/material";
import PaletteOutlinedIcon from "@mui/icons-material/PaletteOutlined";
import CheckIcon from "@mui/icons-material/Check";
import { THEMES, type ThemeKey } from "../theme";

interface Props {
  currentTheme: ThemeKey;
  onSelectTheme: (themeKey: ThemeKey) => void;
  compact?: boolean;
}

export function ThemeSwitcher({
  currentTheme,
  onSelectTheme,
  compact = false,
}: Props) {
  const [anchorEl, setAnchorEl] = useState<HTMLElement | null>(null);
  const open = Boolean(anchorEl);

  const handleClick = (e: React.MouseEvent<HTMLElement>) =>
    setAnchorEl(e.currentTarget);
  const handleClose = () => setAnchorEl(null);

  const currentDef = THEMES[currentTheme] || THEMES.terracotta;
  const themeKeys = Object.keys(THEMES) as ThemeKey[];

  return (
    <>
      <style>{`
        @keyframes paletteTileIn {
          from { opacity: 0; transform: translateY(6px) scale(0.96); }
          to   { opacity: 1; transform: translateY(0)   scale(1); }
        }
        @keyframes checkPop {
          0%   { opacity: 0; transform: scale(0.5); }
          60%  { opacity: 1; transform: scale(1.1); }
          100% { opacity: 1; transform: scale(1); }
        }
        @media (prefers-reduced-motion: reduce) {
          *, *::before, *::after {
            animation-duration: 0.001ms !important;
            transition-duration: 0.001ms !important;
          }
        }
      `}</style>

      {/* ── Trigger ── */}
      {compact ? (
        <IconButton
          onClick={handleClick}
          size="small"
          title="Switch theme"
          sx={{
            width: 34,
            height: 34,
            borderRadius: "10px",
            border: "1px solid",
            borderColor: "divider",
            bgcolor: "background.paper",
            p: 0,
            transition: "background-color 0.15s ease, border-color 0.15s ease",
            "&:hover": {
              bgcolor: "action.hover",
              borderColor: "text.secondary",
            },
          }}
        >
          <ColorSplit
            bg={currentDef.colors.background}
            primary={currentDef.colors.primary}
            size={18}
            radius={6}
          />
        </IconButton>
      ) : (
        <ButtonBase
          onClick={handleClick}
          sx={{
            display: "flex",
            alignItems: "center",
            gap: 1,
            px: 1.25,
            py: 0.75,
            borderRadius: "10px",
            border: "1px solid",
            borderColor: "divider",
            bgcolor: "background.paper",
            transition: "background-color 0.15s ease, border-color 0.15s ease",
            "&:hover": {
              borderColor: "text.secondary",
              bgcolor: "action.hover",
            },
          }}
        >
          <ColorSplit
            bg={currentDef.colors.background}
            primary={currentDef.colors.primary}
            size={18}
            radius={6}
          />
          <Typography
            sx={{
              fontWeight: 600,
              fontSize: "0.78rem",
              color: "text.primary",
              whiteSpace: "nowrap",
            }}
          >
            {currentDef.name}
          </Typography>
          <PaletteOutlinedIcon sx={{ fontSize: 15, color: "text.secondary" }} />
        </ButtonBase>
      )}

      {/* ── Palette grid popover ── */}
      <Popover
        open={open}
        anchorEl={anchorEl}
        onClose={handleClose}
        anchorOrigin={{ vertical: "bottom", horizontal: "right" }}
        transformOrigin={{ vertical: "top", horizontal: "right" }}
        slotProps={{
          paper: {
            sx: {
              mt: 1,
              p: 2.5,
              width: 400,
              maxWidth: "calc(100vw - 24px)",
              borderRadius: "18px",
              border: "1px solid",
              borderColor: "divider",
              boxShadow: "0 24px 48px -16px rgba(0,0,0,0.20)",
              backgroundImage: "none",
            },
          },
        }}
      >
        {/* Title */}
        <Typography
          sx={{
            fontSize: "0.72rem",
            fontWeight: 700,
            textTransform: "uppercase",
            letterSpacing: "0.14em",
            color: "text.secondary",
            mb: 2.5,
          }}
        >
          Color Palette
        </Typography>

        {/* Palette grid */}
        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: "repeat(4, 1fr)",
            gap: 2,
            "@media (max-width: 380px)": {
              gridTemplateColumns: "repeat(3, 1fr)",
            },
          }}
        >
          {themeKeys.map((key, i) => (
            <PaletteSquare
              key={key}
              themeKey={key}
              selected={key === currentTheme}
              index={i}
              onSelect={() => {
                onSelectTheme(key);
                handleClose();
              }}
            />
          ))}
        </Box>
      </Popover>
    </>
  );
}

function ColorSplit({
  bg,
  primary,
  size,
  radius,
}: {
  bg: string;
  primary: string;
  size: number;
  radius: number;
}) {
  return (
    <Box
      sx={{
        position: "relative",
        width: size,
        height: size,
        borderRadius: `${radius}px`,
        overflow: "hidden",
        bgcolor: bg,
        flexShrink: 0,
        border: "1px solid rgba(0,0,0,0.06)",
      }}
    >
      <Box
        sx={{
          position: "absolute",
          inset: 0,
          bgcolor: primary,
          clipPath: "polygon(100% 0, 100% 100%, 0 100%)",
        }}
      />
    </Box>
  );
}

function PaletteSquare({
  themeKey,
  selected,
  index,
  onSelect,
}: {
  themeKey: ThemeKey;
  selected: boolean;
  index: number;
  onSelect: () => void;
}) {
  const theme = THEMES[themeKey];
  const c = theme.colors;
  const isDark = theme.mode === "dark";
  const checkFg = isDark ? "#14110F" : "#FFFFFF";

  return (
    <Tooltip title={theme.name} arrow placement="top" enterDelay={400}>
      <Box
        component="button"
        type="button"
        onClick={onSelect}
        aria-label={`Select ${theme.name}`}
        aria-pressed={selected}
        sx={{
          all: "unset",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          gap: 1,
          cursor: "pointer",
          animation: "paletteTileIn 0.4s cubic-bezier(0.16,1,0.3,1) both",
          animationDelay: `${index * 0.035}s`,
          outline: "none",
          "&:focus-visible .pal-square": {
            boxShadow: `0 0 0 2px ${c.primary}, 0 0 0 4px ${c.background}`,
          },
        }}
      >
        {/* Two-color square */}
        <Box
          className="pal-square"
          sx={{
            position: "relative",
            width: "50%",
            aspectRatio: "1 / 1",
            borderRadius: "8px",
            overflow: "hidden",
            bgcolor: c.background,
            border: selected ? `2px solid ${c.primary}` : "1px solid",
            borderColor: selected ? c.primary : "divider",
            transition:
              "transform 0.2s ease, box-shadow 0.2s ease, border-color 0.2s ease",
            boxShadow: selected
              ? isDark
                ? "0 0 0 4px rgba(255,255,255,0.06)"
                : "0 0 0 4px rgba(0,0,0,0.05)"
              : "none",
            "&:hover": {
              transform: "translateY(-2px)",
              boxShadow: "0 10px 22px -10px rgba(0,0,0,0.28)",
            },
          }}
        >
          {/* Primary triangle (top-right) */}
          <Box
            sx={{
              position: "absolute",
              inset: 0,
              bgcolor: c.primary,
              clipPath: "polygon(100% 0, 100% 100%, 0 100%)",
            }}
          />

          {/* Check badge when selected */}
          {selected && (
            <Box
              sx={{
                position: "absolute",
                top: 10,
                right: 10,
                width: 12,
                height: 12,
                borderRadius: "50%",
                mx: "auto",
                bgcolor: c.primary,
                color: checkFg,
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                border: `2px solid ${c.background}`,
                boxShadow: "0 2px 6px rgba(0,0,0,0.25)",
                animation: "checkPop 0.32s cubic-bezier(0.16,1,0.3,1) both",
              }}
            >
              <CheckIcon sx={{ fontSize: 13 }} />
            </Box>
          )}
        </Box>

        {/* Label */}
        <Typography
          sx={{
            fontSize: "0.68rem",
            fontWeight: selected ? 700 : 600,
            color: selected ? "text.primary" : "text.secondary",
            textAlign: "center",
            lineHeight: 1.25,
            maxWidth: "100%",
            px: 0.25,
            display: "-webkit-box",
            WebkitLineClamp: 2,
            WebkitBoxOrient: "vertical",
            overflow: "hidden",
          }}
        >
          {theme.name}
        </Typography>
      </Box>
    </Tooltip>
  );
}