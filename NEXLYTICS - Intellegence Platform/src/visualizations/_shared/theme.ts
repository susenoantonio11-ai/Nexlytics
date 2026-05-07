/**
 * NEXLYTICS Visualization Theme
 * ==============================
 * Single source of truth for all chart/map/diagram styling.
 * Brand: dark-neon enterprise.
 */

export const NEXLYTICS_THEME = {
  // Brand colors
  bg: "#0A0613",
  bgSurface: "#0F0B1F",
  bgElevated: "#1A1033",

  // Primary brand gradient (used in NEXLYTICS logo)
  primary: "#D61CFF",       // magenta
  primaryAlt: "#7A42FF",    // violet
  secondary: "#008CFF",     // blue
  accent: "#22D3EE",        // cyan
  accentBright: "#67E8F9",

  // Functional
  success: "#22C55E",
  warning: "#F59E0B",
  danger: "#EF4444",
  info: "#3B82F6",

  // Text scale
  text: "#F8FAFC",
  textMuted: "#94A3B8",
  textDim: "#475569",

  // Borders & grid
  border: "rgba(255,255,255,0.08)",
  borderStrong: "rgba(255,255,255,0.15)",
  grid: "rgba(122, 66, 255, 0.10)",
} as const;

/**
 * Sequential color scales (purple → cyan gradient)
 * Used for choropleth, heatmaps, intensity maps.
 */
export const SEQUENTIAL_SCALE = [
  "#1E1B4B",   // darkest indigo
  "#3730A3",
  "#4338CA",
  "#6366F1",
  "#7A42FF",
  "#A855F7",
  "#D61CFF",
  "#EC4899",
  "#F472B6",
  "#FBBF24",   // warm highlight
] as const;

/**
 * Diverging scale (cool to warm) - for sentiment, profit/loss, etc.
 */
export const DIVERGING_SCALE = [
  "#EF4444",   // red (negative)
  "#F87171",
  "#FB923C",
  "#FCD34D",
  "#94A3B8",   // neutral
  "#67E8F9",
  "#22D3EE",
  "#3B82F6",
  "#22C55E",   // green (positive)
] as const;

/**
 * Categorical palette (8 distinct colors).
 */
export const CATEGORICAL_PALETTE = [
  "#D61CFF",
  "#7A42FF",
  "#3B82F6",
  "#22D3EE",
  "#22C55E",
  "#F59E0B",
  "#EC4899",
  "#A78BFA",
] as const;

/**
 * Map a value in [min, max] to a color from the sequential scale.
 */
export function colorFromScale(
  value: number,
  min: number,
  max: number,
  palette: readonly string[] = SEQUENTIAL_SCALE
): string {
  if (max === min) return palette[Math.floor(palette.length / 2)];
  const t = Math.max(0, Math.min(1, (value - min) / (max - min)));
  const idx = Math.min(
    palette.length - 1,
    Math.floor(t * palette.length)
  );
  return palette[idx];
}

/**
 * Format number with appropriate scale (k, M, B).
 */
export function formatCompact(n: number): string {
  if (Math.abs(n) >= 1e9) return (n / 1e9).toFixed(1) + "B";
  if (Math.abs(n) >= 1e6) return (n / 1e6).toFixed(1) + "M";
  if (Math.abs(n) >= 1e3) return (n / 1e3).toFixed(1) + "k";
  return n.toFixed(2);
}

export function formatPercent(n: number, decimals: number = 1): string {
  return (n * 100).toFixed(decimals) + "%";
}
