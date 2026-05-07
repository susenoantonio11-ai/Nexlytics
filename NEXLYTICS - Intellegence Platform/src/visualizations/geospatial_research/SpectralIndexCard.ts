/**
 * SpectralIndexCard - tampilkan hasil indeks spektral (NDWI/MNDWI/NDVI/etc) dengan
 * formula, interpretasi threshold, dan stats.
 */
import {
  NEXLYTICS_THEME,
  svgRoot,
  rect,
  text,
} from "../_shared";
import type { SpectralIndexResult } from "./types";

export interface SpectralIndexCardOptions {
  width?: number;
}

export class SpectralIndexCard {
  render(idx: SpectralIndexResult, options: SpectralIndexCardOptions = {}): string {
    const width = options.width ?? 700;
    const headerH = 70;
    const formulaH = 70;
    const statsH = 100;
    const thresholdsRows = idx.interpretation_thresholds
      ? Object.keys(idx.interpretation_thresholds).length
      : 0;
    const thresholdsH = 40 + thresholdsRows * 26;
    const height = headerH + formulaH + statsH + thresholdsH + 30;

    // Formula display
    let formulaBlock = "";
    if (idx.formula) {
      formulaBlock += rect(20, headerH, width - 40, formulaH - 12, {
        fill: NEXLYTICS_THEME.bgElevated,
        stroke: NEXLYTICS_THEME.primary,
        "stroke-width": 1.5,
        rx: 8,
      });
      formulaBlock += text(35, headerH + 24, "FORMULA", {
        fill: NEXLYTICS_THEME.primary,
        "font-size": 10,
        "font-weight": 800,
        "letter-spacing": 1.5,
        "font-family": "Inter, sans-serif",
      });
      formulaBlock += text(35, headerH + 48, idx.formula, {
        fill: NEXLYTICS_THEME.text,
        "font-size": 14,
        "font-weight": 700,
        "font-family": "JetBrains Mono, monospace",
      });
    }

    // Stats KPI
    const stats = [
      { label: "MIN", value: idx.stats.min, color: NEXLYTICS_THEME.info },
      { label: "MEAN", value: idx.stats.mean, color: NEXLYTICS_THEME.primaryAlt },
      { label: "MAX", value: idx.stats.max, color: NEXLYTICS_THEME.accent },
      { label: "STD", value: idx.stats.std, color: NEXLYTICS_THEME.success },
    ];
    const statW = (width - 60) / 4;
    let statsBlock = "";
    stats.forEach((s, i) => {
      const x = 20 + i * (statW + 10);
      const y = headerH + formulaH;
      statsBlock += rect(x, y, statW, statsH - 10, {
        fill: NEXLYTICS_THEME.bgElevated,
        stroke: s.color,
        "stroke-width": 1,
        rx: 6,
      });
      statsBlock += text(x + 10, y + 18, s.label, {
        fill: NEXLYTICS_THEME.textMuted,
        "font-size": 9,
        "font-weight": 800,
        "letter-spacing": 1.5,
        "font-family": "Inter, sans-serif",
      });
      statsBlock += text(x + 10, y + 50,
        s.value !== null && s.value !== undefined ? s.value.toFixed(3) : "—", {
          fill: s.color,
          "font-size": 18,
          "font-weight": 800,
          "font-family": "JetBrains Mono, monospace",
        });
    });

    // Thresholds
    let thresholdsBlock = "";
    if (idx.interpretation_thresholds) {
      let ty = headerH + formulaH + statsH + 10;
      thresholdsBlock += text(20, ty, "INTERPRETATION THRESHOLDS", {
        fill: NEXLYTICS_THEME.textMuted,
        "font-size": 10,
        "font-weight": 800,
        "letter-spacing": 1.5,
        "font-family": "Inter, sans-serif",
      });
      ty += 22;
      Object.entries(idx.interpretation_thresholds).forEach(([key, value]) => {
        thresholdsBlock += rect(15, ty - 8, width - 30, 22, {
          fill: NEXLYTICS_THEME.bgElevated, rx: 4,
        });
        thresholdsBlock += text(25, ty + 6, key.toUpperCase().replace(/_/g, " "), {
          fill: NEXLYTICS_THEME.text,
          "font-size": 11,
          "font-weight": 700,
          "font-family": "Inter, sans-serif",
        });
        thresholdsBlock += text(280, ty + 6, value, {
          fill: NEXLYTICS_THEME.accent,
          "font-size": 11,
          "font-family": "JetBrains Mono, monospace",
        });
        ty += 26;
      });
    }

    // Header
    const header =
      text(20, 28, idx.name, {
        fill: NEXLYTICS_THEME.text,
        "font-size": 18,
        "font-weight": 800,
        "font-family": "Inter, sans-serif",
      }) +
      text(20, 50, idx.purpose || "Spectral index for raster analysis", {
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
      formulaBlock +
      statsBlock +
      thresholdsBlock;

    return svgRoot(width, height, inner);
  }
}
