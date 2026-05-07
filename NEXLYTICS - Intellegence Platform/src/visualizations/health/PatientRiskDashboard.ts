/**
 * PatientRiskDashboard - clinical metrics card dashboard.
 * Shows ROC-AUC, sensitivity, specificity, PPV, NPV with clinical context.
 */
import {
  NEXLYTICS_THEME,
  svgRoot,
  rect,
  text,
  formatPercent,
} from "../_shared";
import type { PatientRiskResult } from "./types";

export interface PatientRiskDashboardOptions {
  width?: number;
  title?: string;
}

export class PatientRiskDashboard {
  render(data: PatientRiskResult, options: PatientRiskDashboardOptions = {}): string {
    const width = options.width ?? 900;
    const title = options.title ?? "Patient Risk Model Performance";
    const m = data.metrics;

    // Top KPI cards
    const cards = [
      {
        label: "ROC-AUC", value: m.roc_auc ?? 0, format: "decimal",
        color: NEXLYTICS_THEME.primary,
        context: "Discrimination ability"
      },
      {
        label: "PR-AUC", value: m.pr_auc ?? 0, format: "decimal",
        color: NEXLYTICS_THEME.primaryAlt,
        context: "Robust to imbalance"
      },
      {
        label: "Sensitivity", value: m.sensitivity ?? 0, format: "percent",
        color: NEXLYTICS_THEME.success,
        context: "Detected high-risk"
      },
      {
        label: "Specificity", value: m.specificity ?? 0, format: "percent",
        color: NEXLYTICS_THEME.accent,
        context: "Correctly cleared low-risk"
      },
      {
        label: "PPV", value: m.ppv ?? 0, format: "percent",
        color: NEXLYTICS_THEME.secondary,
        context: "Predicted+ → actually high-risk"
      },
      {
        label: "Brier Score", value: m.brier_score ?? 0, format: "decimal",
        color: NEXLYTICS_THEME.warning,
        context: "Lower = better calibration"
      },
    ];

    const cardW = (width - 40 - 5 * 12) / 6;
    const cardH = 110;
    let kpiCards = "";
    cards.forEach((c, i) => {
      const x = 20 + i * (cardW + 12);
      const y = 80;
      kpiCards += rect(x, y, cardW, cardH, {
        fill: NEXLYTICS_THEME.bgElevated,
        stroke: c.color,
        "stroke-width": 1.5,
        rx: 8,
      });
      kpiCards += rect(x, y, cardW, 4, { fill: c.color, rx: 2 });
      kpiCards += text(x + 12, y + 26, c.label.toUpperCase(), {
        fill: NEXLYTICS_THEME.textMuted,
        "font-size": 10, "font-weight": 700, "letter-spacing": 1.5,
        "font-family": "Inter, sans-serif",
      });

      const formatted = c.format === "percent"
        ? formatPercent(c.value)
        : c.value.toFixed(3);

      kpiCards += text(x + 12, y + 60, formatted, {
        fill: c.color,
        "font-size": 24, "font-weight": 800,
        "font-family": "Inter, sans-serif",
      });
      kpiCards += text(x + 12, y + 88, c.context, {
        fill: NEXLYTICS_THEME.textMuted,
        "font-size": 9.5,
        "font-family": "Inter, sans-serif",
      });
    });

    // Calibration plot mini
    let calibration = "";
    let calibrationY = 80 + cardH + 30;
    const calibW = 380;
    const calibH = 230;
    if (data.calibration?.available && data.calibration.predicted_proba_bin) {
      calibration += rect(20, calibrationY, calibW, calibH, {
        fill: NEXLYTICS_THEME.bgElevated, stroke: NEXLYTICS_THEME.border, rx: 8,
      });
      calibration += text(35, calibrationY + 25, "CALIBRATION CURVE", {
        fill: NEXLYTICS_THEME.text,
        "font-size": 12, "font-weight": 800, "letter-spacing": 1.5,
        "font-family": "Inter, sans-serif",
      });
      calibration += text(35, calibrationY + 42, "Predicted vs actual probability", {
        fill: NEXLYTICS_THEME.textMuted,
        "font-size": 10,
        "font-family": "Inter, sans-serif",
      });

      // Plot area
      const px = 50, py = calibrationY + 60;
      const pw = calibW - 80, ph = calibH - 90;
      calibration += rect(px, py, pw, ph, {
        fill: NEXLYTICS_THEME.bgSurface,
        stroke: NEXLYTICS_THEME.border,
        rx: 4,
      });
      // Diagonal (perfect calibration)
      calibration += `<line x1="${px}" y1="${py + ph}" x2="${px + pw}" y2="${py}" stroke="${NEXLYTICS_THEME.textDim}" stroke-width="1" stroke-dasharray="4,4" />`;
      // Plot points
      const xs = data.calibration.predicted_proba_bin;
      const ys = data.calibration.actual_rate_bin || [];
      const points: string[] = [];
      xs.forEach((xv, i) => {
        const yv = ys[i] ?? 0;
        const cx = px + xv * pw;
        const cy = py + ph - yv * ph;
        points.push(`${cx},${cy}`);
        calibration += `<circle cx="${cx}" cy="${cy}" r="4" fill="${NEXLYTICS_THEME.primary}" />`;
      });
      if (points.length > 1) {
        calibration += `<polyline points="${points.join(" ")}" fill="none" stroke="${NEXLYTICS_THEME.primary}" stroke-width="2" opacity="0.85" />`;
      }
    }

    // Confusion matrix mini (right side)
    const cmX = calibW + 40;
    const cmW = width - cmX - 20;
    const cmH = calibH;
    let cmSvg = "";
    cmSvg += rect(cmX, calibrationY, cmW, cmH, {
      fill: NEXLYTICS_THEME.bgElevated,
      stroke: NEXLYTICS_THEME.border,
      rx: 8,
    });
    cmSvg += text(cmX + 15, calibrationY + 25, "CONFUSION MATRIX", {
      fill: NEXLYTICS_THEME.text,
      "font-size": 12, "font-weight": 800, "letter-spacing": 1.5,
      "font-family": "Inter, sans-serif",
    });
    if (data.confusion_matrix && data.confusion_matrix.length > 0) {
      const n = data.confusion_matrix.length;
      const cellSize = Math.min(((cmW - 100) / n), (cmH - 80) / n);
      const cmStartX = cmX + 70;
      const cmStartY = calibrationY + 50;
      for (let i = 0; i < n; i++) {
        for (let j = 0; j < n; j++) {
          const v = data.confusion_matrix[i][j];
          const max = Math.max(...data.confusion_matrix.flat());
          const intensity = max > 0 ? v / max : 0;
          cmSvg += rect(
            cmStartX + j * cellSize,
            cmStartY + i * cellSize,
            cellSize - 2, cellSize - 2,
            {
              fill: i === j ? NEXLYTICS_THEME.success : NEXLYTICS_THEME.danger,
              opacity: 0.3 + 0.7 * intensity,
              rx: 3,
            }
          );
          cmSvg += text(
            cmStartX + j * cellSize + cellSize / 2,
            cmStartY + i * cellSize + cellSize / 2 + 4,
            String(v), {
              fill: NEXLYTICS_THEME.text,
              "text-anchor": "middle",
              "font-size": Math.max(10, cellSize / 4),
              "font-weight": 700,
              "font-family": "Inter, sans-serif",
            }
          );
        }
        // Class labels
        cmSvg += text(cmStartX - 8, cmStartY + i * cellSize + cellSize / 2 + 4,
          data.classes[i], {
            fill: NEXLYTICS_THEME.text,
            "text-anchor": "end",
            "font-size": 10,
            "font-weight": 600,
            "font-family": "Inter, sans-serif",
          });
      }
    }

    const height = calibrationY + calibH + 40;

    const header =
      text(20, 30, title, {
        fill: NEXLYTICS_THEME.text,
        "font-size": 18, "font-weight": 700,
        "font-family": "Inter, sans-serif",
      }) +
      text(20, 52, `Model: ${data.algorithm}`, {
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
      kpiCards +
      calibration +
      cmSvg;

    return svgRoot(width, height, inner);
  }
}
