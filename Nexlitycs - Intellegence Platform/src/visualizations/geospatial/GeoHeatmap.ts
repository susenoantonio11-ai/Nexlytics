/**
 * GeoHeatmap - density visualization with intensity-based coloring.
 */
import {
  NEXLYTICS_THEME,
  SEQUENTIAL_SCALE,
  svgRoot,
  rect,
  circle,
  text,
  el,
  formatCompact,
} from "../_shared";
import { Equirectangular } from "./projection";
import type { HeatmapResult } from "./types";

export interface GeoHeatmapOptions {
  width?: number;
  height?: number;
  title?: string;
}

export class GeoHeatmap {
  render(data: HeatmapResult, options: GeoHeatmapOptions = {}): string {
    const width = options.width ?? 720;
    const height = options.height ?? 480;
    const title = options.title ?? "Location Heatmap";

    if (data.cells.length === 0) {
      return svgRoot(width, height,
        rect(0, 0, width, height, { fill: NEXLYTICS_THEME.bg, rx: 12 }) +
        text(width / 2, height / 2, "No location data", {
          fill: NEXLYTICS_THEME.textMuted,
          "text-anchor": "middle",
          "font-family": "Inter, sans-serif",
        })
      );
    }

    const proj = new Equirectangular({
      bbox: data.bounding_box,
      width,
      height: height - 80,
      padding: 40,
    });

    // Render heat cells using radial gradient circles for soft glow effect
    let heatSvg = "";
    for (const cell of data.cells) {
      const { x, y } = proj.toXY(cell.lat, cell.lon);
      const colorIdx = Math.min(
        SEQUENTIAL_SCALE.length - 1,
        Math.floor(cell.intensity * SEQUENTIAL_SCALE.length)
      );
      const color = SEQUENTIAL_SCALE[colorIdx];
      const radius = 8 + cell.intensity * 18;

      // Soft outer glow
      heatSvg += circle(x, y + 60, radius * 1.6, {
        fill: color,
        opacity: cell.intensity * 0.15,
      });
      // Mid glow
      heatSvg += circle(x, y + 60, radius * 1.1, {
        fill: color,
        opacity: cell.intensity * 0.35,
      });
      // Core
      heatSvg += circle(x, y + 60, radius * 0.6, {
        fill: color,
        opacity: cell.intensity * 0.85,
      });
    }

    // Header
    const header =
      text(20, 30, title, {
        fill: NEXLYTICS_THEME.text,
        "font-size": 18, "font-weight": 700,
        "font-family": "Inter, sans-serif",
      }) +
      text(20, 50,
        `${data.cells.length} cells · max ${formatCompact(data.max_intensity_value)}`
        + (data.weight_column ? ` · weighted by ${data.weight_column}` : "")
        + (data.smoothed ? " · smoothed" : ""),
        {
          fill: NEXLYTICS_THEME.textMuted,
          "font-size": 11,
          "font-family": "Inter, sans-serif",
        }
      );

    // Color scale legend
    const legendW = 180;
    const legendX = width - legendW - 20;
    const legendY = height - 30;
    let legend = "";
    SEQUENTIAL_SCALE.forEach((c, i) => {
      legend += rect(legendX + (i / SEQUENTIAL_SCALE.length) * legendW, legendY, legendW / SEQUENTIAL_SCALE.length, 8, {
        fill: c,
      });
    });
    legend += text(legendX, legendY - 6, "low", {
      fill: NEXLYTICS_THEME.textMuted, "font-size": 10, "font-family": "Inter, sans-serif",
    });
    legend += text(legendX + legendW - 25, legendY - 6, "high", {
      fill: NEXLYTICS_THEME.textMuted, "font-size": 10, "font-family": "Inter, sans-serif",
    });

    const inner =
      rect(0, 0, width, height, { fill: NEXLYTICS_THEME.bg, rx: 12 }) +
      rect(20, 60, width - 40, height - 80, {
        fill: NEXLYTICS_THEME.bgSurface,
        stroke: NEXLYTICS_THEME.border,
        rx: 8,
      }) +
      heatSvg +
      header +
      legend;

    return svgRoot(width, height, inner);
  }
}
