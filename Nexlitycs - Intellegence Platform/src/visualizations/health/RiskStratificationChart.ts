/**
 * RiskStratificationChart - tier funnel visualization with intervention details.
 */
import {
  NEXLYTICS_THEME,
  svgRoot,
  rect,
  text,
  formatPercent,
} from "../_shared";
import type { RiskStratificationResult } from "./types";

export interface RiskStratificationChartOptions {
  width?: number;
  title?: string;
}

export class RiskStratificationChart {
  render(data: RiskStratificationResult, options: RiskStratificationChartOptions = {}): string {
    const width = options.width ?? 800;
    const tiers = data.tier_summary;
    const headerH = 90;
    const tierRowH = 90;
    const height = headerH + tiers.length * tierRowH + 40;

    const title = options.title ?? "Patient Risk Stratification";
    const totalPatients = data.n_patients;

    let body = "";
    tiers.forEach((tier, idx) => {
      const y = headerH + idx * tierRowH;
      const proportion = tier.proportion;
      const widthScale = Math.max(0.05, proportion); // min 5% visible
      const tierBarW = (width - 60) * widthScale;

      // Card background
      body += rect(20, y, width - 40, tierRowH - 14, {
        fill: NEXLYTICS_THEME.bgElevated,
        stroke: tier.color,
        "stroke-width": 1.5,
        rx: 8,
        opacity: 0.95,
      });
      body += rect(20, y, 4, tierRowH - 14, { fill: tier.color, rx: 2 });

      // Tier name
      body += text(40, y + 24, tier.tier.toUpperCase(), {
        fill: tier.color,
        "font-size": 13, "font-weight": 800, "letter-spacing": 2,
        "font-family": "Inter, sans-serif",
      });

      // Patient count + proportion
      body += text(40, y + 48, String(tier.n_patients), {
        fill: NEXLYTICS_THEME.text,
        "font-size": 22, "font-weight": 800,
        "font-family": "Inter, sans-serif",
      });
      body += text(110, y + 48, `(${formatPercent(tier.proportion)} of cohort)`, {
        fill: NEXLYTICS_THEME.textMuted,
        "font-size": 11,
        "font-family": "Inter, sans-serif",
      });

      // Threshold range
      body += text(40, y + 66, `Risk score: ${tier.lower_threshold.toFixed(2)} – ${tier.upper_threshold.toFixed(2)}`, {
        fill: NEXLYTICS_THEME.textMuted,
        "font-size": 10,
        "font-family": "Inter, sans-serif",
      });

      // Visual count bar (top right area)
      const barX = 320;
      const barW = 200;
      body += rect(barX, y + 32, barW, 20, {
        fill: NEXLYTICS_THEME.bgSurface, rx: 4,
      });
      body += rect(barX, y + 32, barW * proportion, 20, {
        fill: tier.color, opacity: 0.85, rx: 4,
      });

      // Intervention text
      body += text(barX + barW + 20, y + 24, "INTERVENTION", {
        fill: NEXLYTICS_THEME.textMuted,
        "font-size": 9, "font-weight": 700, "letter-spacing": 1.5,
        "font-family": "Inter, sans-serif",
      });
      const interventionLines = this.wrap(tier.intervention, 50);
      interventionLines.slice(0, 2).forEach((line, i) => {
        body += text(barX + barW + 20, y + 44 + i * 14, line, {
          fill: NEXLYTICS_THEME.text,
          "font-size": 10,
          "font-family": "Inter, sans-serif",
        });
      });
    });

    const header =
      text(20, 30, title, {
        fill: NEXLYTICS_THEME.text,
        "font-size": 18, "font-weight": 700,
        "font-family": "Inter, sans-serif",
      }) +
      text(20, 52, `${totalPatients} patients · 4 risk tiers · percentile-based`, {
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
      body;

    return svgRoot(width, height, inner);
  }

  private wrap(s: string, maxChars: number): string[] {
    const words = s.split(" ");
    const lines: string[] = [];
    let line = "";
    for (const w of words) {
      if ((line + " " + w).length > maxChars) {
        if (line) lines.push(line);
        line = w;
      } else {
        line = line ? line + " " + w : w;
      }
    }
    if (line) lines.push(line);
    return lines;
  }
}
