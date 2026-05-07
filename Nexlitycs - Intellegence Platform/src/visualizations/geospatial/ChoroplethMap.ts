/**
 * ChoroplethMap - region-aggregated metric visualization.
 *
 * Without external GeoJSON polygons, we render a horizontal bar/treemap-style
 * representation that shows region rank + intensity color.
 * For full polygon choropleth, integrate Leaflet + GeoJSON.
 */
import {
  NEXLYTICS_THEME,
  SEQUENTIAL_SCALE,
  colorFromScale,
  svgRoot,
  rect,
  text,
  formatCompact,
} from "../_shared";
import type { ChoroplethResult } from "./types";

export interface ChoroplethOptions {
  width?: number;
  height?: number;
  title?: string;
  maxBars?: number;
}

export class ChoroplethMap {
  render(data: ChoroplethResult, options: ChoroplethOptions = {}): string {
    const width = options.width ?? 720;
    const maxBars = options.maxBars ?? 15;
    const regions = data.regions.slice(0, maxBars);
    const barHeight = 28;
    const barGap = 8;
    const headerHeight = 70;
    const footerHeight = 50;
    const height = options.height ??
      headerHeight + footerHeight + regions.length * (barHeight + barGap);

    const title = options.title ?? `${data.metric_column} by ${data.region_column}`;
    const minVal = data.min_value;
    const maxVal = data.max_value;

    const labelWidth = 140;
    const valueLabelWidth = 100;
    const barAreaX = labelWidth + 20;
    const barAreaWidth = width - barAreaX - valueLabelWidth - 20;

    let body = "";
    regions.forEach((r, i) => {
      const y = headerHeight + i * (barHeight + barGap);
      const ratio = maxVal === minVal ? 1 : (r.value - minVal) / (maxVal - minVal);
      const barWidth = ratio * barAreaWidth;
      const color = colorFromScale(r.value, minVal, maxVal, SEQUENTIAL_SCALE);

      // Region label
      body += text(20, y + barHeight / 2 + 5, r.region, {
        fill: NEXLYTICS_THEME.text,
        "font-size": 12,
        "font-weight": 600,
        "font-family": "Inter, sans-serif",
      });

      // Track (background bar)
      body += rect(barAreaX, y + 6, barAreaWidth, barHeight - 12, {
        fill: NEXLYTICS_THEME.bgElevated,
        rx: 4,
      });

      // Filled bar
      body += rect(barAreaX, y + 6, barWidth, barHeight - 12, {
        fill: color,
        rx: 4,
        opacity: 0.85,
      });

      // Glow stripe at end
      body += rect(barAreaX + barWidth - 2, y + 6, 2, barHeight - 12, {
        fill: NEXLYTICS_THEME.accentBright,
        opacity: 0.6,
      });

      // Value
      body += text(barAreaX + barAreaWidth + 10, y + barHeight / 2 + 5, formatCompact(r.value), {
        fill: NEXLYTICS_THEME.text,
        "font-size": 12,
        "font-weight": 700,
        "font-family": "Inter, sans-serif",
      });
    });

    // Header
    const header =
      text(20, 28, title, {
        fill: NEXLYTICS_THEME.text,
        "font-size": 16,
        "font-weight": 700,
        "font-family": "Inter, sans-serif",
      }) +
      text(20, 50, `${data.n_regions} regions · agg=${data.agg_method}`, {
        fill: NEXLYTICS_THEME.textMuted,
        "font-size": 11,
        "font-family": "Inter, sans-serif",
      });

    // Legend gradient
    let legend = "";
    const legendY = height - 30;
    const legendW = 180;
    const legendX = width - legendW - 20;
    const stops = SEQUENTIAL_SCALE.length;
    for (let i = 0; i < stops; i++) {
      legend += rect(
        legendX + (i / stops) * legendW, legendY, legendW / stops, 8,
        { fill: SEQUENTIAL_SCALE[i] }
      );
    }
    legend += text(legendX, legendY - 6, "low", {
      fill: NEXLYTICS_THEME.textMuted, "font-size": 10, "font-family": "Inter, sans-serif",
    });
    legend += text(legendX + legendW - 20, legendY - 6, "high", {
      fill: NEXLYTICS_THEME.textMuted, "font-size": 10, "font-family": "Inter, sans-serif",
    });

    const inner =
      rect(0, 0, width, height, { fill: NEXLYTICS_THEME.bg, rx: 12 }) +
      rect(10, 10, width - 20, height - 20, {
        fill: NEXLYTICS_THEME.bgSurface,
        stroke: NEXLYTICS_THEME.border,
        rx: 8,
      }) +
      header +
      body +
      legend;

    return svgRoot(width, height, inner);
  }
}
