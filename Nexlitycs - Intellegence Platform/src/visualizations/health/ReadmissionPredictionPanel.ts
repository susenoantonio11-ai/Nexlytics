/**
 * ReadmissionPredictionPanel - clinical summary + intervention recommendations.
 */
import {
  NEXLYTICS_THEME,
  svgRoot,
  rect,
  text,
  formatPercent,
} from "../_shared";
import type { ReadmissionResult } from "./types";

export interface ReadmissionPanelOptions {
  width?: number;
  title?: string;
}

export class ReadmissionPredictionPanel {
  render(data: ReadmissionResult, options: ReadmissionPanelOptions = {}): string {
    const width = options.width ?? 900;
    const headerHeight = 90;
    const summaryHeight = 130;
    const interventionRowHeight = 80;
    const interventions = data.intervention_recommendations;
    const height = headerHeight + summaryHeight + interventions.length * interventionRowHeight + 60;

    const title = options.title ?? "Hospital Readmission Risk - Clinical Summary";
    const m = data.metrics;

    // Summary card
    let summary = "";
    summary += rect(20, headerHeight, width - 40, summaryHeight, {
      fill: NEXLYTICS_THEME.bgElevated,
      stroke: NEXLYTICS_THEME.primary,
      "stroke-width": 1.5,
      rx: 8,
    });
    summary += rect(20, headerHeight, 4, summaryHeight, {
      fill: NEXLYTICS_THEME.primary, rx: 2,
    });

    summary += text(40, headerHeight + 28, "MODEL CLINICAL SUMMARY", {
      fill: NEXLYTICS_THEME.primary,
      "font-size": 11, "font-weight": 800, "letter-spacing": 1.5,
      "font-family": "Inter, sans-serif",
    });

    // Wrap the long summary text into multiple lines
    const summaryText = data.clinical_summary;
    const lines = this.wrapText(summaryText, 100);
    lines.forEach((line, i) => {
      summary += text(40, headerHeight + 50 + i * 16, line, {
        fill: NEXLYTICS_THEME.text,
        "font-size": 11,
        "font-family": "Inter, sans-serif",
      });
    });

    // Intervention tiers
    let tiersSvg = "";
    const interventionsTopY = headerHeight + summaryHeight + 30;
    interventions.forEach((interv, idx) => {
      const y = interventionsTopY + idx * interventionRowHeight;
      const tierColors: Record<string, string> = {
        "high_risk_top_10pct": NEXLYTICS_THEME.danger,
        "high_risk_top_25pct": "#F97316",
        "medium_risk": NEXLYTICS_THEME.warning,
        "low_risk": NEXLYTICS_THEME.success,
      };
      const color = tierColors[interv.tier] || NEXLYTICS_THEME.textMuted;

      tiersSvg += rect(20, y, width - 40, interventionRowHeight - 12, {
        fill: NEXLYTICS_THEME.bgElevated,
        stroke: color,
        "stroke-width": 1,
        rx: 8,
      });
      tiersSvg += rect(20, y, 4, interventionRowHeight - 12, {
        fill: color, rx: 2,
      });

      tiersSvg += text(40, y + 22, interv.tier.toUpperCase().replace(/_/g, " "), {
        fill: color,
        "font-size": 11, "font-weight": 800, "letter-spacing": 1.5,
        "font-family": "Inter, sans-serif",
      });
      tiersSvg += text(40, y + 42, interv.intervention, {
        fill: NEXLYTICS_THEME.text,
        "font-size": 13, "font-weight": 700,
        "font-family": "Inter, sans-serif",
      });
      tiersSvg += text(40, y + 60, this.truncate(interv.details, 90), {
        fill: NEXLYTICS_THEME.textMuted,
        "font-size": 10,
        "font-family": "Inter, sans-serif",
      });

      // Expected impact (right side)
      tiersSvg += text(width - 30, y + 22, "EXPECTED IMPACT", {
        fill: NEXLYTICS_THEME.textMuted,
        "text-anchor": "end",
        "font-size": 9, "font-weight": 700, "letter-spacing": 1.5,
        "font-family": "Inter, sans-serif",
      });
      tiersSvg += text(width - 30, y + 50, this.truncate(interv.expected_impact, 50), {
        fill: NEXLYTICS_THEME.text,
        "text-anchor": "end",
        "font-size": 10, "font-weight": 600,
        "font-family": "Inter, sans-serif",
      });
    });

    // Header
    const rocLabel = m.roc_auc !== undefined ? `ROC-AUC ${m.roc_auc.toFixed(3)}` : "";
    const sensLabel = m.sensitivity !== undefined ? `Sensitivity ${formatPercent(m.sensitivity)}` : "";
    const header =
      text(20, 30, title, {
        fill: NEXLYTICS_THEME.text,
        "font-size": 18, "font-weight": 700,
        "font-family": "Inter, sans-serif",
      }) +
      text(20, 52, `${data.algorithm} · ${rocLabel} · ${sensLabel}`, {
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
      summary +
      tiersSvg;

    return svgRoot(width, height, inner);
  }

  private truncate(s: string, n: number): string {
    return s.length <= n ? s : s.slice(0, n - 3) + "...";
  }

  private wrapText(text: string, charsPerLine: number): string[] {
    const words = text.split(" ");
    const lines: string[] = [];
    let line = "";
    for (const w of words) {
      if ((line + " " + w).length > charsPerLine) {
        if (line) lines.push(line);
        line = w;
      } else {
        line = line ? line + " " + w : w;
      }
    }
    if (line) lines.push(line);
    return lines.slice(0, 4);  // cap at 4 lines
  }
}
