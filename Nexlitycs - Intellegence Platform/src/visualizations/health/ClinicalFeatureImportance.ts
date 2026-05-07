/**
 * ClinicalFeatureImportance - feature bars + clinical context tooltip text.
 */
import {
  NEXLYTICS_THEME,
  CATEGORICAL_PALETTE,
  svgRoot,
  rect,
  text,
} from "../_shared";
import type { FeatureImportanceResult } from "./types";

export interface ClinicalFeatureImportanceOptions {
  width?: number;
  title?: string;
  maxRows?: number;
}

export class ClinicalFeatureImportance {
  render(data: FeatureImportanceResult, options: ClinicalFeatureImportanceOptions = {}): string {
    const width = options.width ?? 800;
    const maxRows = options.maxRows ?? 12;
    const features = data.top_features.slice(0, maxRows);
    const rowHeight = 56;
    const headerHeight = 90;
    const height = headerHeight + features.length * rowHeight + 40;

    const title = "Clinical Feature Importance";

    const featureNameX = 20;
    const importanceBarX = 220;
    const importanceBarWidth = 220;
    const contextX = importanceBarX + importanceBarWidth + 20;
    const contextWidth = width - contextX - 30;

    let body = "";
    features.forEach((f, idx) => {
      const y = headerHeight + idx * rowHeight;
      const stripe = idx % 2 === 0 ? NEXLYTICS_THEME.bgElevated : NEXLYTICS_THEME.bgSurface;
      body += rect(15, y, width - 30, rowHeight - 6, { fill: stripe, rx: 6 });

      const color = CATEGORICAL_PALETTE[idx % CATEGORICAL_PALETTE.length];

      // Rank badge
      body += rect(featureNameX, y + 12, 28, 28, {
        fill: color, opacity: 0.2, rx: 6,
      });
      body += text(featureNameX + 14, y + 31, String(idx + 1), {
        fill: color, "text-anchor": "middle",
        "font-size": 14, "font-weight": 800,
        "font-family": "Inter, sans-serif",
      });

      // Feature name + unit
      body += text(featureNameX + 38, y + 24, f.feature, {
        fill: NEXLYTICS_THEME.text,
        "font-size": 12, "font-weight": 700,
        "font-family": "Inter, sans-serif",
      });
      const unitText = f.clinical_unit
        ? `unit: ${f.clinical_unit}` + (f.normal_range ? ` · normal ${f.normal_range[0]}-${f.normal_range[1]}` : "")
        : "no clinical reference";
      body += text(featureNameX + 38, y + 40, unitText, {
        fill: NEXLYTICS_THEME.textMuted,
        "font-size": 10,
        "font-family": "Inter, sans-serif",
      });

      // Importance bar
      body += rect(importanceBarX, y + 18, importanceBarWidth, 16, {
        fill: NEXLYTICS_THEME.bgElevated, rx: 4,
      });
      body += rect(importanceBarX, y + 18, importanceBarWidth * f.normalized, 16, {
        fill: color, opacity: 0.85, rx: 4,
      });
      body += text(importanceBarX + 6, y + 30, f.importance.toFixed(4), {
        fill: NEXLYTICS_THEME.text,
        "font-size": 10, "font-weight": 700,
        "font-family": "Inter, sans-serif",
      });

      // Clinical context (truncated)
      const contextText = f.clinical_context
        ? this.truncate(f.clinical_context, 80)
        : "No specific clinical reference available for this feature.";
      body += text(contextX, y + 24, contextText, {
        fill: NEXLYTICS_THEME.textMuted,
        "font-size": 10,
        "font-family": "Inter, sans-serif",
      });
    });

    // Headers
    let columnHeaders = "";
    columnHeaders += text(featureNameX, headerHeight - 15, "RANK · FEATURE", {
      fill: NEXLYTICS_THEME.textMuted,
      "font-size": 10, "font-weight": 700, "letter-spacing": 1.5,
      "font-family": "Inter, sans-serif",
    });
    columnHeaders += text(importanceBarX, headerHeight - 15, "IMPORTANCE", {
      fill: NEXLYTICS_THEME.textMuted,
      "font-size": 10, "font-weight": 700, "letter-spacing": 1.5,
      "font-family": "Inter, sans-serif",
    });
    columnHeaders += text(contextX, headerHeight - 15, "CLINICAL CONTEXT", {
      fill: NEXLYTICS_THEME.textMuted,
      "font-size": 10, "font-weight": 700, "letter-spacing": 1.5,
      "font-family": "Inter, sans-serif",
    });

    const header =
      text(20, 30, title, {
        fill: NEXLYTICS_THEME.text,
        "font-size": 18, "font-weight": 700,
        "font-family": "Inter, sans-serif",
      }) +
      text(20, 52,
        `Top ${features.length} of ${data.n_features_total} features · with clinical context where available`,
        {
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
      columnHeaders +
      body;

    return svgRoot(width, height, inner);
  }

  private truncate(s: string, n: number): string {
    return s.length <= n ? s : s.slice(0, n - 3) + "...";
  }
}
