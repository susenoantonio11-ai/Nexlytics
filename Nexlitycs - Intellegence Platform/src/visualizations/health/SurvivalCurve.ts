/**
 * SurvivalCurve - Kaplan-Meier step plot.
 */
import {
  NEXLYTICS_THEME,
  CATEGORICAL_PALETTE,
  svgRoot,
  rect,
  text,
  el,
  formatPercent,
} from "../_shared";
import type { SurvivalResult, SurvivalCurve as SurvivalCurveData } from "./types";

export interface SurvivalCurveOptions {
  width?: number;
  height?: number;
  title?: string;
}

export class SurvivalCurve {
  render(data: SurvivalResult, options: SurvivalCurveOptions = {}): string {
    const width = options.width ?? 720;
    const height = options.height ?? 480;
    const title = options.title ?? "Kaplan-Meier Survival Curves";

    if (!data.curves || data.curves.length === 0) {
      return svgRoot(width, height,
        rect(0, 0, width, height, { fill: NEXLYTICS_THEME.bg, rx: 12 }) +
        text(width / 2, height / 2, "No survival data", {
          fill: NEXLYTICS_THEME.textMuted, "text-anchor": "middle",
          "font-family": "Inter, sans-serif",
        })
      );
    }

    // Determine plot area
    const plotX = 70;
    const plotY = 90;
    const plotW = width - plotX - 200;
    const plotH = height - plotY - 80;

    // Find max time across all curves
    const maxTime = Math.max(...data.curves.map(c => c.max_followup_time || 0)) || 1;

    // Plot box
    let plot = rect(plotX, plotY, plotW, plotH, {
      fill: NEXLYTICS_THEME.bgElevated,
      stroke: NEXLYTICS_THEME.border,
      rx: 4,
    });

    // Axis
    plot += el("line", {
      x1: plotX, y1: plotY + plotH, x2: plotX + plotW, y2: plotY + plotH,
      stroke: NEXLYTICS_THEME.textMuted, "stroke-width": 1,
    });
    plot += el("line", {
      x1: plotX, y1: plotY, x2: plotX, y2: plotY + plotH,
      stroke: NEXLYTICS_THEME.textMuted, "stroke-width": 1,
    });

    // Y axis tick labels (0%, 25%, 50%, 75%, 100%)
    [0, 0.25, 0.5, 0.75, 1].forEach(s => {
      const y = plotY + plotH - s * plotH;
      plot += el("line", {
        x1: plotX - 4, x2: plotX, y1: y, y2: y,
        stroke: NEXLYTICS_THEME.textMuted, "stroke-width": 1,
      });
      plot += text(plotX - 8, y + 4, `${(s * 100).toFixed(0)}%`, {
        fill: NEXLYTICS_THEME.textMuted,
        "text-anchor": "end",
        "font-size": 10,
        "font-family": "Inter, sans-serif",
      });
      // Grid line
      plot += el("line", {
        x1: plotX, x2: plotX + plotW, y1: y, y2: y,
        stroke: NEXLYTICS_THEME.grid, "stroke-width": 0.5,
      });
    });

    // X axis tick labels
    [0, 0.25, 0.5, 0.75, 1].forEach(s => {
      const x = plotX + s * plotW;
      const t = s * maxTime;
      plot += text(x, plotY + plotH + 18, t.toFixed(0), {
        fill: NEXLYTICS_THEME.textMuted,
        "text-anchor": "middle",
        "font-size": 10,
        "font-family": "Inter, sans-serif",
      });
    });

    plot += text(plotX + plotW / 2, plotY + plotH + 42, "TIME (days)", {
      fill: NEXLYTICS_THEME.textMuted,
      "text-anchor": "middle",
      "font-size": 10, "font-weight": 700, "letter-spacing": 1.5,
      "font-family": "Inter, sans-serif",
    });

    plot += text(20, plotY + plotH / 2, "SURVIVAL", {
      fill: NEXLYTICS_THEME.textMuted,
      "font-size": 10, "font-weight": 700, "letter-spacing": 1.5,
      "font-family": "Inter, sans-serif",
      transform: `rotate(-90 20 ${plotY + plotH / 2})`,
    });

    // Render each curve as step plot
    let curves = "";
    data.curves.forEach((c, idx) => {
      const color = CATEGORICAL_PALETTE[idx % CATEGORICAL_PALETTE.length];
      let pathD = "";
      let prevY = plotY; // start at survival = 1
      c.points.forEach((p, i) => {
        const x = plotX + (p.time / maxTime) * plotW;
        const y = plotY + plotH - p.survival * plotH;
        if (i === 0) {
          pathD = `M ${x} ${y}`;
          prevY = y;
        } else {
          // step: horizontal then vertical
          pathD += ` H ${x} V ${y}`;
        }
        // Censoring tick mark
        if (p.n_censored && p.n_censored > 0) {
          curves += el("line", {
            x1: x, y1: y - 4, x2: x, y2: y + 4,
            stroke: color, "stroke-width": 1.5,
          });
        }
      });
      curves += el("path", {
        d: pathD,
        fill: "none",
        stroke: color,
        "stroke-width": 2.5,
        opacity: 0.9,
      });
    });

    // Legend (right side)
    const legendX = plotX + plotW + 30;
    const legendY = plotY;
    let legend = rect(legendX - 10, legendY - 10, 170,
      data.curves.length * 60 + 60, {
        fill: NEXLYTICS_THEME.bgElevated,
        stroke: NEXLYTICS_THEME.border,
        rx: 6,
    });
    legend += text(legendX, legendY + 8, "GROUPS", {
      fill: NEXLYTICS_THEME.textMuted,
      "font-size": 10, "font-weight": 800, "letter-spacing": 1.5,
      "font-family": "Inter, sans-serif",
    });
    let ly = legendY + 30;
    data.curves.forEach((c, idx) => {
      const color = CATEGORICAL_PALETTE[idx % CATEGORICAL_PALETTE.length];
      legend += el("line", {
        x1: legendX, x2: legendX + 18, y1: ly, y2: ly,
        stroke: color, "stroke-width": 3,
      });
      legend += text(legendX + 24, ly + 4, c.group, {
        fill: NEXLYTICS_THEME.text,
        "font-size": 11, "font-weight": 700,
        "font-family": "Inter, sans-serif",
      });
      legend += text(legendX, ly + 20, `n=${c.n_subjects}, events=${c.n_events}`, {
        fill: NEXLYTICS_THEME.textMuted,
        "font-size": 10,
        "font-family": "Inter, sans-serif",
      });
      legend += text(legendX, ly + 36, `Median: ${c.median_survival_time?.toFixed(0) ?? "n/a"}`, {
        fill: NEXLYTICS_THEME.textMuted,
        "font-size": 10,
        "font-family": "Inter, sans-serif",
      });
      ly += 60;
    });

    // Log-rank test result
    let logRank = "";
    if (data.log_rank_test?.available) {
      const sig = data.log_rank_test.p_value! < 0.05;
      logRank = text(20, height - 20,
        `Log-rank p=${data.log_rank_test.p_value!.toFixed(4)} ${sig ? "(significant)" : "(not significant)"}`,
        {
          fill: sig ? NEXLYTICS_THEME.success : NEXLYTICS_THEME.textMuted,
          "font-size": 11, "font-weight": 600,
          "font-family": "Inter, sans-serif",
        }
      );
    }

    const header =
      text(20, 30, title, {
        fill: NEXLYTICS_THEME.text,
        "font-size": 18, "font-weight": 700,
        "font-family": "Inter, sans-serif",
      }) +
      text(20, 52, `${data.n_subjects} subjects · ${data.n_events} events · censoring ${formatPercent(data.censoring_rate)}`, {
        fill: NEXLYTICS_THEME.textMuted,
        "font-size": 11,
        "font-family": "Inter, sans-serif",
      });

    const inner =
      rect(0, 0, width, height, { fill: NEXLYTICS_THEME.bg, rx: 12 }) +
      rect(10, 10, width - 20, height - 20, {
        fill: NEXLYTICS_THEME.bgSurface,
        stroke: NEXLYTICS_THEME.border,
        rx: 8,
      }) +
      header +
      plot +
      curves +
      legend +
      logRank;

    return svgRoot(width, height, inner);
  }
}
