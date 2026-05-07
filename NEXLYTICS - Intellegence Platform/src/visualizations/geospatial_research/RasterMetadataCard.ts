/**
 * RasterMetadataCard - menampilkan metadata GeoTIFF dengan styling Nexlytics.
 */
import {
  NEXLYTICS_THEME,
  svgRoot,
  rect,
  text,
  formatCompact,
} from "../_shared";
import type { RasterMetadata } from "./types";

export interface RasterMetadataCardOptions {
  width?: number;
  title?: string;
}

export class RasterMetadataCard {
  render(meta: RasterMetadata, options: RasterMetadataCardOptions = {}): string {
    const width = options.width ?? 800;
    const title = options.title ?? meta.file_name;
    const bands = meta.bands || [];
    const headerHeight = 90;
    const metricsHeight = 110;
    const bandsHeight = 50 + bands.length * 32;
    const height = headerHeight + metricsHeight + bandsHeight + 50;

    // Top-level metrics
    const metrics = [
      { label: "CRS", value: meta.crs || "—", color: NEXLYTICS_THEME.primary },
      { label: "DIMENSIONS", value: `${meta.width || 0} × ${meta.height || 0}`, color: NEXLYTICS_THEME.primaryAlt },
      { label: "BANDS", value: String(meta.n_bands || 0), color: NEXLYTICS_THEME.secondary },
      { label: "RESOLUTION", value: meta.resolution_x ? `${meta.resolution_x.toFixed(4)}` : "—", color: NEXLYTICS_THEME.accent },
    ];
    const cardW = (width - 60) / metrics.length;

    let metricsBlock = "";
    metrics.forEach((m, i) => {
      const x = 20 + i * (cardW + 10);
      const y = headerHeight;
      metricsBlock += rect(x, y, cardW, metricsHeight - 10, {
        fill: NEXLYTICS_THEME.bgElevated,
        stroke: m.color,
        "stroke-width": 1.5,
        rx: 8,
      });
      metricsBlock += rect(x, y, cardW, 3, { fill: m.color, rx: 1.5 });
      metricsBlock += text(x + 12, y + 24, m.label, {
        fill: NEXLYTICS_THEME.textMuted,
        "font-size": 9.5,
        "font-weight": 800,
        "letter-spacing": 1.5,
        "font-family": "Inter, sans-serif",
      });
      metricsBlock += text(x + 12, y + 60, m.value, {
        fill: m.color,
        "font-size": 18,
        "font-weight": 800,
        "font-family": "Inter, sans-serif",
      });
    });

    // Bounding box
    const bbox = meta.bounding_box;
    let bboxBlock = "";
    if (bbox) {
      bboxBlock += text(20, headerHeight + metricsHeight + 8, "BOUNDING BOX (lat/lon)", {
        fill: NEXLYTICS_THEME.textMuted,
        "font-size": 10,
        "font-weight": 700,
        "letter-spacing": 1.5,
        "font-family": "Inter, sans-serif",
      });
      bboxBlock += text(20, headerHeight + metricsHeight + 28,
        `(${bbox.min_y.toFixed(4)}, ${bbox.min_x.toFixed(4)}) → (${bbox.max_y.toFixed(4)}, ${bbox.max_x.toFixed(4)})`,
        {
          fill: NEXLYTICS_THEME.text,
          "font-size": 12,
          "font-family": "JetBrains Mono, monospace",
        }
      );
    }

    // Bands table
    let bandsBlock = "";
    let by = headerHeight + metricsHeight + 60;
    bandsBlock += text(20, by, "BANDS", {
      fill: NEXLYTICS_THEME.textMuted,
      "font-size": 10,
      "font-weight": 700,
      "letter-spacing": 1.5,
      "font-family": "Inter, sans-serif",
    });
    by += 18;
    // Column headers
    const cols = ["#", "NAME", "MIN", "MAX", "MEAN", "STD", "NODATA"];
    const colWidths = [40, 130, 110, 110, 110, 110, 80];
    let colX = 20;
    cols.forEach((c, i) => {
      bandsBlock += text(colX, by, c, {
        fill: NEXLYTICS_THEME.textMuted,
        "font-size": 9,
        "font-weight": 800,
        "letter-spacing": 1,
        "font-family": "Inter, sans-serif",
      });
      colX += colWidths[i];
    });

    by += 14;
    bands.forEach((b, i) => {
      const stripe = i % 2 === 0 ? NEXLYTICS_THEME.bgElevated : NEXLYTICS_THEME.bgSurface;
      bandsBlock += rect(15, by - 10, width - 30, 30, { fill: stripe, rx: 4 });
      let cx = 20;
      const cells = [
        String(b.band_id),
        b.band_name,
        b.min_value.toFixed(3),
        b.max_value.toFixed(3),
        b.mean_value.toFixed(3),
        b.std_value.toFixed(3),
        (b.nodata_percentage || 0).toFixed(1) + "%",
      ];
      cells.forEach((cell, ci) => {
        bandsBlock += text(cx, by + 6, cell, {
          fill: ci === 1 ? NEXLYTICS_THEME.accent : NEXLYTICS_THEME.text,
          "font-size": 11,
          "font-weight": ci === 1 ? 700 : 500,
          "font-family": "JetBrains Mono, monospace",
        });
        cx += colWidths[ci];
      });
      by += 32;
    });

    // Header
    const header =
      text(20, 32, title, {
        fill: NEXLYTICS_THEME.text,
        "font-size": 17,
        "font-weight": 700,
        "font-family": "Inter, sans-serif",
      }) +
      text(20, 54, `Source: ${meta.source || "Uploaded GeoTIFF"}`, {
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
      metricsBlock +
      bboxBlock +
      bandsBlock;

    return svgRoot(width, height, inner);
  }
}
