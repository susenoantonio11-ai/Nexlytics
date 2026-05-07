/**
 * RegionPerformanceMap - composite ranking + per-KPI mini-bars per region.
 * Looks like a competition leaderboard with multi-metric breakdown.
 */
import {
  NEXLYTICS_THEME,
  CATEGORICAL_PALETTE,
  SEQUENTIAL_SCALE,
  colorFromScale,
  svgRoot,
  rect,
  text,
  formatCompact,
} from "../_shared";
import type { RegionPerformanceResult } from "./types";

export interface RegionPerformanceMapOptions {
  width?: number;
  title?: string;
  maxRows?: number;
}

export class RegionPerformanceMap {
  render(data: RegionPerformanceResult, options: RegionPerformanceMapOptions = {}): string {
    const width = options.width ?? 900;
    const maxRows = options.maxRows ?? 10;
    const rows = data.regions_ranked.slice(0, maxRows);

    const rowHeight = 50;
    const headerHeight = 90;
    const colWidthRank = 50;
    const colWidthRegion = 160;
    const colWidthScore = 100;
    const kpiAreaStart = colWidthRank + colWidthRegion + colWidthScore + 30;
    const kpiAreaWidth = width - kpiAreaStart - 20;
    const kpiCount = data.kpi_columns.length;
    const kpiColWidth = kpiAreaWidth / Math.max(1, kpiCount);

    const height = headerHeight + rows.length * rowHeight + 40;

    // Header row
    let header =
      text(20, 30, "Regional Performance Leaderboard", {
        fill: NEXLYTICS_THEME.text,
        "font-size": 16, "font-weight": 700,
        "font-family": "Inter, sans-serif",
      }) +
      text(20, 52, `${data.n_regions} regions ranked across ${kpiCount} KPIs`, {
        fill: NEXLYTICS_THEME.textMuted,
        "font-size": 11,
        "font-family": "Inter, sans-serif",
      });

    // Column headers
    const colHeaderY = headerHeight - 15;
    header += text(20, colHeaderY, "RANK", {
      fill: NEXLYTICS_THEME.textMuted, "font-size": 10, "font-weight": 700, "letter-spacing": 1,
      "font-family": "Inter, sans-serif",
    });
    header += text(20 + colWidthRank, colHeaderY, "REGION", {
      fill: NEXLYTICS_THEME.textMuted, "font-size": 10, "font-weight": 700, "letter-spacing": 1,
      "font-family": "Inter, sans-serif",
    });
    header += text(20 + colWidthRank + colWidthRegion, colHeaderY, "SCORE", {
      fill: NEXLYTICS_THEME.textMuted, "font-size": 10, "font-weight": 700, "letter-spacing": 1,
      "font-family": "Inter, sans-serif",
    });
    data.kpi_columns.forEach((kpi, i) => {
      header += text(kpiAreaStart + i * kpiColWidth, colHeaderY, kpi.toUpperCase(), {
        fill: NEXLYTICS_THEME.textMuted, "font-size": 10, "font-weight": 700, "letter-spacing": 1,
        "font-family": "Inter, sans-serif",
      });
    });

    // Rows
    let body = "";
    rows.forEach((r, idx) => {
      const y = headerHeight + idx * rowHeight;
      const stripeColor = idx % 2 === 0 ? NEXLYTICS_THEME.bgSurface : NEXLYTICS_THEME.bg;
      body += rect(15, y, width - 30, rowHeight - 4, {
        fill: stripeColor,
        rx: 6,
      });

      // Rank with medal color
      const rankColor =
        idx === 0 ? "#FBBF24" : // gold
        idx === 1 ? "#94A3B8" : // silver
        idx === 2 ? "#D97706" : // bronze
        NEXLYTICS_THEME.textMuted;
      body += text(20, y + rowHeight / 2 + 5, `#${r.rank}`, {
        fill: rankColor,
        "font-size": 16, "font-weight": 800,
        "font-family": "Inter, sans-serif",
      });

      // Region name
      body += text(20 + colWidthRank, y + rowHeight / 2 + 5, r.region as string, {
        fill: NEXLYTICS_THEME.text,
        "font-size": 13, "font-weight": 700,
        "font-family": "Inter, sans-serif",
      });

      // Composite score with progress bar
      const scoreX = 20 + colWidthRank + colWidthRegion;
      const composite = (r.composite_score as number);
      const scoreColor = colorFromScale(composite, 0, 1, SEQUENTIAL_SCALE);
      body += rect(scoreX, y + rowHeight / 2 - 4, 80, 8, {
        fill: NEXLYTICS_THEME.bgElevated, rx: 3,
      });
      body += rect(scoreX, y + rowHeight / 2 - 4, 80 * composite, 8, {
        fill: scoreColor, rx: 3, opacity: 0.85,
      });
      body += text(scoreX, y + rowHeight / 2 + 18, composite.toFixed(2), {
        fill: NEXLYTICS_THEME.textMuted,
        "font-size": 10,
        "font-family": "Inter, sans-serif",
      });

      // Per-KPI mini bars (normalized)
      data.kpi_columns.forEach((kpi, i) => {
        const norm = (r[kpi + "_normalized"] as number) ?? 0;
        const raw = (r[kpi] as number) ?? 0;
        const x = kpiAreaStart + i * kpiColWidth;
        const barW = Math.max(50, kpiColWidth - 20);
        const color = CATEGORICAL_PALETTE[i % CATEGORICAL_PALETTE.length];

        body += rect(x, y + rowHeight / 2 - 4, barW, 8, {
          fill: NEXLYTICS_THEME.bgElevated, rx: 3,
        });
        body += rect(x, y + rowHeight / 2 - 4, barW * norm, 8, {
          fill: color, rx: 3, opacity: 0.85,
        });
        body += text(x, y + rowHeight / 2 + 18, formatCompact(raw), {
          fill: NEXLYTICS_THEME.text,
          "font-size": 10, "font-weight": 600,
          "font-family": "Inter, sans-serif",
        });
      });
    });

    const inner =
      rect(0, 0, width, height, { fill: NEXLYTICS_THEME.bg, rx: 12 }) +
      rect(10, 10, width - 20, height - 20, {
        fill: NEXLYTICS_THEME.bgSurface,
        stroke: NEXLYTICS_THEME.border,
        rx: 8,
      }) +
      header +
      body;

    return svgRoot(width, height, inner);
  }
}
