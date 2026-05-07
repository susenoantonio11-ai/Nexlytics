/**
 * FloodResultDashboard - dashboard summary hasil flood classification.
 * KPI cards (flooded area, percentage), evaluation metrics, feature importance.
 */
import {
  NEXLYTICS_THEME,
  CATEGORICAL_PALETTE,
  svgRoot,
  rect,
  text,
  formatCompact,
  formatPercent,
} from "../_shared";
import type {
  FloodClassificationSummary,
  FloodEvaluationMetrics,
  FeatureImportanceItem,
} from "./types";

export interface FloodResultDashboardOptions {
  width?: number;
  title?: string;
}

export class FloodResultDashboard {
  render(
    summary: FloodClassificationSummary,
    metrics: FloodEvaluationMetrics | null,
    featureImportance: FeatureImportanceItem[],
    options: FloodResultDashboardOptions = {}
  ): string {
    const width = options.width ?? 1000;
    const title = options.title ?? "Flood Classification Results";

    const headerH = 100;
    const summaryH = 130;
    const metricsH = metrics ? 180 : 0;
    const featureH = featureImportance.length > 0 ? 50 + featureImportance.length * 32 : 0;
    const height = headerH + summaryH + metricsH + featureH + 50;

    // ===== HEADER =====
    const header =
      text(20, 32, title, {
        fill: NEXLYTICS_THEME.text,
        "font-size": 22,
        "font-weight": 800,
        "font-family": "Inter, sans-serif",
      }) +
      text(20, 56, summary.method, {
        fill: NEXLYTICS_THEME.primary,
        "font-size": 12,
        "font-weight": 700,
        "letter-spacing": 1.5,
        "font-family": "Inter, sans-serif",
      });

    // ===== TOP-LEVEL FLOOD SUMMARY =====
    const summaryCards = [
      {
        label: "FLOODED AREA",
        value: summary.flooded_area_km2 !== undefined
          ? `${summary.flooded_area_km2.toFixed(2)} km²`
          : `${formatCompact(summary.n_flooded_pixels)} px`,
        color: NEXLYTICS_THEME.danger,
      },
      {
        label: "FLOODED %",
        value: `${summary.flooded_percentage.toFixed(2)}%`,
        color: NEXLYTICS_THEME.warning,
      },
      {
        label: "TOTAL PIXELS",
        value: formatCompact(summary.n_total_pixels),
        color: NEXLYTICS_THEME.primary,
      },
      {
        label: "THRESHOLD",
        value: summary.threshold !== undefined ? summary.threshold.toString() : "AUTO",
        color: NEXLYTICS_THEME.accent,
      },
    ];
    const cardW = (width - 60) / 4;
    let summaryBlock = "";
    summaryCards.forEach((c, i) => {
      const x = 20 + i * (cardW + 10);
      const y = headerH;
      summaryBlock += rect(x, y, cardW, summaryH - 10, {
        fill: NEXLYTICS_THEME.bgElevated,
        stroke: c.color,
        "stroke-width": 1.5,
        rx: 8,
      });
      summaryBlock += rect(x, y, cardW, 4, { fill: c.color, rx: 2 });
      summaryBlock += text(x + 14, y + 28, c.label, {
        fill: NEXLYTICS_THEME.textMuted,
        "font-size": 10,
        "font-weight": 800,
        "letter-spacing": 1.5,
        "font-family": "Inter, sans-serif",
      });
      summaryBlock += text(x + 14, y + 70, c.value, {
        fill: c.color,
        "font-size": 22,
        "font-weight": 800,
        "font-family": "Inter, sans-serif",
      });
    });

    // ===== EVALUATION METRICS =====
    let metricsBlock = "";
    if (metrics) {
      const my = headerH + summaryH + 20;
      metricsBlock += text(20, my, "EVALUATION METRICS", {
        fill: NEXLYTICS_THEME.textMuted,
        "font-size": 11,
        "font-weight": 800,
        "letter-spacing": 2,
        "font-family": "Inter, sans-serif",
      });

      const evalCards = [
        { label: "F1", value: metrics.f1, color: NEXLYTICS_THEME.primary },
        { label: "IoU", value: metrics.iou, color: NEXLYTICS_THEME.primaryAlt },
        { label: "KAPPA", value: metrics.kappa, color: NEXLYTICS_THEME.secondary },
        { label: "PRECISION", value: metrics.precision, color: NEXLYTICS_THEME.accent },
        { label: "RECALL", value: metrics.recall, color: NEXLYTICS_THEME.success },
        { label: "ROC-AUC", value: metrics.roc_auc, color: NEXLYTICS_THEME.warning },
      ].filter((m) => m.value !== undefined && m.value !== null);

      const ecW = (width - 60) / evalCards.length;
      const ey = my + 10;
      evalCards.forEach((c, i) => {
        const x = 20 + i * (ecW + 5);
        metricsBlock += rect(x, ey, ecW - 5, 90, {
          fill: NEXLYTICS_THEME.bgElevated,
          stroke: c.color,
          "stroke-width": 1,
          rx: 6,
        });
        metricsBlock += rect(x, ey, ecW - 5, 3, { fill: c.color, rx: 1.5 });
        metricsBlock += text(x + 10, ey + 22, c.label, {
          fill: NEXLYTICS_THEME.textMuted,
          "font-size": 9,
          "font-weight": 800,
          "letter-spacing": 1.5,
          "font-family": "Inter, sans-serif",
        });
        metricsBlock += text(x + 10, ey + 60, (c.value as number).toFixed(3), {
          fill: c.color,
          "font-size": 22,
          "font-weight": 800,
          "font-family": "JetBrains Mono, monospace",
        });
        // Quality bar
        const barW = ecW - 25;
        metricsBlock += rect(x + 10, ey + 75, barW, 6, {
          fill: NEXLYTICS_THEME.bgSurface, rx: 3,
        });
        metricsBlock += rect(x + 10, ey + 75, barW * (c.value as number), 6, {
          fill: c.color, opacity: 0.85, rx: 3,
        });
      });

      // Interpretation summary
      if (metrics.interpretation) {
        metricsBlock += rect(20, ey + 105, width - 40, 40, {
          fill: NEXLYTICS_THEME.bgElevated,
          stroke: metrics.interpretation.deployment_ready ? NEXLYTICS_THEME.success : NEXLYTICS_THEME.warning,
          "stroke-width": 1.5,
          rx: 6,
        });
        metricsBlock += text(35, ey + 130,
          metrics.interpretation.summary.length > 130
            ? metrics.interpretation.summary.slice(0, 127) + "..."
            : metrics.interpretation.summary,
          {
            fill: NEXLYTICS_THEME.text,
            "font-size": 11,
            "font-family": "Inter, sans-serif",
          });
      }
    }

    // ===== FEATURE IMPORTANCE =====
    let featureBlock = "";
    if (featureImportance.length > 0) {
      const fy = headerH + summaryH + metricsH + 20;
      featureBlock += text(20, fy, "FEATURE IMPORTANCE", {
        fill: NEXLYTICS_THEME.textMuted,
        "font-size": 11,
        "font-weight": 800,
        "letter-spacing": 2,
        "font-family": "Inter, sans-serif",
      });

      const maxImp = Math.max(...featureImportance.map((f) => f.importance));
      const rowY0 = fy + 18;
      featureImportance.forEach((f, i) => {
        const ry = rowY0 + i * 32;
        const stripe = i % 2 === 0 ? NEXLYTICS_THEME.bgElevated : NEXLYTICS_THEME.bgSurface;
        featureBlock += rect(15, ry, width - 30, 26, { fill: stripe, rx: 4 });

        const color = CATEGORICAL_PALETTE[i % CATEGORICAL_PALETTE.length];
        // Rank
        featureBlock += text(25, ry + 17, `#${f.rank}`, {
          fill: color,
          "font-size": 12,
          "font-weight": 800,
          "font-family": "Inter, sans-serif",
        });
        // Feature name
        featureBlock += text(70, ry + 17, f.feature, {
          fill: NEXLYTICS_THEME.text,
          "font-size": 12,
          "font-weight": 700,
          "font-family": "Inter, sans-serif",
        });
        // Importance bar
        const barX = 280;
        const barW = width - barX - 80;
        featureBlock += rect(barX, ry + 9, barW, 10, {
          fill: NEXLYTICS_THEME.bgSurface, rx: 3,
        });
        featureBlock += rect(barX, ry + 9, barW * (f.importance / maxImp), 10, {
          fill: color, opacity: 0.85, rx: 3,
        });
        // Value
        featureBlock += text(width - 60, ry + 17, f.importance.toFixed(4), {
          fill: NEXLYTICS_THEME.textMuted,
          "font-size": 10,
          "font-family": "JetBrains Mono, monospace",
        });
      });
    }

    const inner =
      rect(0, 0, width, height, { fill: NEXLYTICS_THEME.bg, rx: 12 }) +
      rect(10, 10, width - 20, height - 20, {
        fill: NEXLYTICS_THEME.bgSurface,
        stroke: NEXLYTICS_THEME.border,
        rx: 8,
      }) +
      header +
      summaryBlock +
      metricsBlock +
      featureBlock;

    return svgRoot(width, height, inner);
  }
}
