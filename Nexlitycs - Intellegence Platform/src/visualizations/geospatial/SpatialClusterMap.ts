/**
 * SpatialClusterMap - DBSCAN cluster visualization on geo projection.
 * Each cluster gets a distinct color; outliers are shown as dim X marks.
 */
import {
  NEXLYTICS_THEME,
  CATEGORICAL_PALETTE,
  svgRoot,
  rect,
  circle,
  text,
  el,
} from "../_shared";
import { Equirectangular } from "./projection";
import type { SpatialClusterResult, MapPoint, BoundingBox } from "./types";

export interface SpatialClusterMapOptions {
  width?: number;
  height?: number;
  title?: string;
  showCentroids?: boolean;
}

export class SpatialClusterMap {
  render(
    points: MapPoint[],
    clusterResult: SpatialClusterResult,
    options: SpatialClusterMapOptions = {}
  ): string {
    const width = options.width ?? 720;
    const height = options.height ?? 480;
    const title = options.title ?? "Spatial Clusters";

    if (points.length === 0 || !clusterResult.labels) {
      return svgRoot(width, height,
        rect(0, 0, width, height, { fill: NEXLYTICS_THEME.bg, rx: 12 }) +
        text(width / 2, height / 2, "No cluster data", {
          fill: NEXLYTICS_THEME.textMuted,
          "text-anchor": "middle",
          "font-family": "Inter, sans-serif",
        })
      );
    }

    const bbox = this.computeBbox(points);
    const proj = new Equirectangular({ bbox, width, height: height - 80, padding: 40 });

    // Color per cluster ID
    const clusterColors = new Map<number, string>();
    let palIdx = 0;
    for (const c of clusterResult.clusters) {
      clusterColors.set(c.cluster_id, CATEGORICAL_PALETTE[palIdx % CATEGORICAL_PALETTE.length]);
      palIdx++;
    }

    // Draw points
    let pointSvg = "";
    points.forEach((p, i) => {
      const { x, y } = proj.toXY(p.lat, p.lon);
      const cy = y + 60;
      const label = clusterResult.labels[i];

      if (label === -1) {
        // Outlier: dim X mark
        pointSvg += el("line", {
          x1: x - 4, y1: cy - 4, x2: x + 4, y2: cy + 4,
          stroke: NEXLYTICS_THEME.textDim, "stroke-width": 1.5,
        });
        pointSvg += el("line", {
          x1: x - 4, y1: cy + 4, x2: x + 4, y2: cy - 4,
          stroke: NEXLYTICS_THEME.textDim, "stroke-width": 1.5,
        });
      } else {
        const color = clusterColors.get(label) || NEXLYTICS_THEME.textMuted;
        pointSvg += circle(x, cy, 5, {
          fill: color,
          opacity: 0.75,
          stroke: NEXLYTICS_THEME.bg,
          "stroke-width": 1,
        });
      }
    });

    // Centroids overlay
    let centroidSvg = "";
    if (options.showCentroids !== false) {
      for (const c of clusterResult.clusters) {
        const { x, y } = proj.toXY(c.centroid_lat, c.centroid_lon);
        const cy = y + 60;
        const color = clusterColors.get(c.cluster_id)!;
        // Larger ring + label
        centroidSvg += circle(x, cy, 12, {
          fill: "none", stroke: color, "stroke-width": 2, opacity: 0.8,
        });
        centroidSvg += text(x, cy + 4, `C${c.cluster_id}`, {
          fill: color,
          "text-anchor": "middle",
          "font-size": 10,
          "font-weight": 700,
          "font-family": "Inter, sans-serif",
        });
      }
    }

    // Header + stats
    const header =
      text(20, 30, title, {
        fill: NEXLYTICS_THEME.text,
        "font-size": 18, "font-weight": 700,
        "font-family": "Inter, sans-serif",
      }) +
      text(20, 50,
        `${clusterResult.n_clusters} clusters · ${clusterResult.n_outliers} outliers · eps=${clusterResult.eps_km}km`,
        { fill: NEXLYTICS_THEME.textMuted, "font-size": 11, "font-family": "Inter, sans-serif" }
      );

    // Legend (cluster sizes)
    const legendX = width - 200;
    let legendY = 90;
    let legend = rect(legendX - 10, legendY - 10, 190,
      Math.min(clusterResult.clusters.length, 8) * 18 + 30,
      { fill: NEXLYTICS_THEME.bgSurface, stroke: NEXLYTICS_THEME.border, rx: 6 }
    );
    legend += text(legendX, legendY + 5, "Top clusters", {
      fill: NEXLYTICS_THEME.textMuted,
      "font-size": 10, "font-weight": 700,
      "font-family": "Inter, sans-serif",
    });
    legendY += 20;
    clusterResult.clusters.slice(0, 8).forEach((c) => {
      const color = clusterColors.get(c.cluster_id)!;
      legend += circle(legendX + 5, legendY, 4, { fill: color });
      legend += text(legendX + 18, legendY + 4,
        `C${c.cluster_id}: ${c.n_points} pts (${c.spread_km.toFixed(1)}km spread)`,
        { fill: NEXLYTICS_THEME.text, "font-size": 9.5, "font-family": "Inter, sans-serif" }
      );
      legendY += 18;
    });

    const inner =
      rect(0, 0, width, height, { fill: NEXLYTICS_THEME.bg, rx: 12 }) +
      rect(20, 60, width - 40, height - 80, {
        fill: NEXLYTICS_THEME.bgSurface,
        stroke: NEXLYTICS_THEME.border,
        rx: 8,
      }) +
      pointSvg +
      centroidSvg +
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
    const lat_pad = (max_lat - min_lat) * 0.05 || 0.1;
    const lon_pad = (max_lon - min_lon) * 0.05 || 0.1;
    return {
      min_lat: min_lat - lat_pad, max_lat: max_lat + lat_pad,
      min_lon: min_lon - lon_pad, max_lon: max_lon + lon_pad,
    };
  }
}
