/**
 * GeoMap - basic point map.
 * Renders points on an equirectangular projection with Nexlytics dark-neon style.
 *
 * Folium/Leaflet-style: each point can have label, value, category.
 */
import {
  NEXLYTICS_THEME,
  CATEGORICAL_PALETTE,
  svgRoot,
  rect,
  circle,
  text,
  group,
  el,
  formatCompact,
} from "../_shared";
import { Equirectangular } from "./projection";
import type { MapPoint, BoundingBox } from "./types";

export interface GeoMapOptions {
  width?: number;
  height?: number;
  title?: string;
  subtitle?: string;
  showLegend?: boolean;
  pointSize?: number;
}

export class GeoMap {
  render(points: MapPoint[], options: GeoMapOptions = {}): string {
    const width = options.width ?? 720;
    const height = options.height ?? 480;
    const title = options.title ?? "Geographic Distribution";
    const subtitle = options.subtitle ?? `${points.length} locations`;
    const pointSize = options.pointSize ?? 4;

    if (points.length === 0) {
      return this.emptyState(width, height, "No location data");
    }

    const bbox = this.computeBbox(points);
    const proj = new Equirectangular({ bbox, width, height: height - 80, padding: 40 });

    // Group by category for legend + coloring
    const categories = Array.from(
      new Set(points.map((p) => p.category ?? "Default"))
    );
    const colorMap = new Map<string, string>();
    categories.forEach((cat, i) =>
      colorMap.set(cat, CATEGORICAL_PALETTE[i % CATEGORICAL_PALETTE.length])
    );

    // Draw points
    let pointSvg = "";
    for (const p of points) {
      const { x, y } = proj.toXY(p.lat, p.lon);
      const fill = colorMap.get(p.category ?? "Default")!;
      const r = p.value ? Math.max(pointSize, Math.min(pointSize * 3, pointSize + p.value / 100)) : pointSize;
      pointSvg += circle(x, y + 60, r, {
        fill,
        opacity: 0.7,
        stroke: NEXLYTICS_THEME.bg,
        "stroke-width": 1,
      });
      // Glow
      pointSvg += circle(x, y + 60, r + 2, {
        fill: "none",
        stroke: fill,
        opacity: 0.25,
        "stroke-width": 1.5,
      });
    }

    // Title bar
    const header =
      text(20, 30, title, {
        fill: NEXLYTICS_THEME.text,
        "font-size": 18,
        "font-weight": 700,
        "font-family": "Inter, sans-serif",
      }) +
      text(20, 50, subtitle, {
        fill: NEXLYTICS_THEME.textMuted,
        "font-size": 11,
        "font-family": "Inter, sans-serif",
      });

    // Legend
    let legend = "";
    if (options.showLegend !== false && categories.length > 1) {
      let lx = width - 160;
      let ly = 25;
      legend += rect(lx - 10, ly - 15, 150, categories.length * 20 + 15, {
        fill: NEXLYTICS_THEME.bgSurface,
        stroke: NEXLYTICS_THEME.border,
        rx: 6,
      });
      categories.forEach((cat, i) => {
        const cy = ly + i * 20;
        legend += circle(lx + 5, cy, 4, { fill: colorMap.get(cat)! });
        legend += text(lx + 18, cy + 4, cat, {
          fill: NEXLYTICS_THEME.text,
          "font-size": 10,
          "font-family": "Inter, sans-serif",
        });
      });
    }

    // Background grid (subtle longitude/latitude lines)
    const gridSvg = this.drawGrid(width, height - 80, 60);

    const inner =
      rect(0, 0, width, height, {
        fill: NEXLYTICS_THEME.bg,
        rx: 12,
      }) +
      rect(20, 60, width - 40, height - 80, {
        fill: NEXLYTICS_THEME.bgSurface,
        stroke: NEXLYTICS_THEME.border,
        rx: 8,
      }) +
      gridSvg +
      pointSvg +
      header +
      legend;

    return svgRoot(width, height, inner);
  }

  private computeBbox(points: MapPoint[]): BoundingBox {
    let min_lat = Infinity, max_lat = -Infinity;
    let min_lon = Infinity, max_lon = -Infinity;
    for (const p of points) {
      if (p.lat < min_lat) min_lat = p.lat;
      if (p.lat > max_lat) max_lat = p.lat;
      if (p.lon < min_lon) min_lon = p.lon;
      if (p.lon > max_lon) max_lon = p.lon;
    }
    // Add small margin
    const lat_pad = (max_lat - min_lat) * 0.05 || 0.1;
    const lon_pad = (max_lon - min_lon) * 0.05 || 0.1;
    return {
      min_lat: min_lat - lat_pad,
      max_lat: max_lat + lat_pad,
      min_lon: min_lon - lon_pad,
      max_lon: max_lon + lon_pad,
    };
  }

  private drawGrid(width: number, height: number, offsetY: number): string {
    let g = "";
    const cols = 8, rows = 5;
    for (let i = 0; i <= cols; i++) {
      const x = 20 + (i / cols) * (width - 40);
      g += el("line", {
        x1: x, x2: x, y1: offsetY, y2: offsetY + height,
        stroke: NEXLYTICS_THEME.grid,
        "stroke-width": 0.5,
      });
    }
    for (let i = 0; i <= rows; i++) {
      const y = offsetY + (i / rows) * height;
      g += el("line", {
        x1: 20, x2: width - 20, y1: y, y2: y,
        stroke: NEXLYTICS_THEME.grid,
        "stroke-width": 0.5,
      });
    }
    return g;
  }

  private emptyState(width: number, height: number, msg: string): string {
    return svgRoot(width, height,
      rect(0, 0, width, height, { fill: NEXLYTICS_THEME.bg, rx: 12 }) +
      text(width / 2, height / 2, msg, {
        fill: NEXLYTICS_THEME.textMuted,
        "text-anchor": "middle",
        "font-size": 14,
        "font-family": "Inter, sans-serif",
      })
    );
  }
}
