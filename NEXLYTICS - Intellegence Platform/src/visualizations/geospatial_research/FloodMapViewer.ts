/**
 * FloodMapViewer - high-level wrapper around LeafletMap khusus untuk flood research.
 *
 * Features:
 * - Multi-layer: original imagery, flood mask, probability map, AOI boundary
 * - Layer toggle dengan opacity slider
 * - Click → show pixel info (lat/lon + flood probability)
 * - Built-in stats card (flooded area, percentage)
 */
import { NEXLYTICS_THEME, escapeXml } from "../_shared";
import { LeafletMap, type RasterLayerSpec } from "./LeafletMap";

export interface FloodMapViewerOptions {
  containerId: string;
  centerLat?: number;
  centerLon?: number;
  zoom?: number;
}

export interface FloodViewerData {
  imagery_url?: string;            // PNG tile URL atau image overlay
  imagery_bounds?: [[number, number], [number, number]];
  flood_mask_url?: string;
  flood_mask_bounds?: [[number, number], [number, number]];
  probability_url?: string;
  probability_bounds?: [[number, number], [number, number]];
  aoi_geojson?: any;
  flooded_polygons_geojson?: any;
  stats?: {
    flooded_pixels: number;
    total_pixels: number;
    flooded_percentage: number;
    flooded_area_km2?: number;
  };
}

export class FloodMapViewer {
  private map: LeafletMap;
  private statsContainerId: string;
  private clickInfoContainerId: string;

  constructor(private options: FloodMapViewerOptions) {
    this.map = new LeafletMap({
      containerId: options.containerId,
      centerLat: options.centerLat,
      centerLon: options.centerLon,
      zoom: options.zoom ?? 11,
    });
    this.statsContainerId = `${options.containerId}-stats`;
    this.clickInfoContainerId = `${options.containerId}-click-info`;
  }

  /**
   * Initialize map dan tampilkan layers.
   */
  init(data: FloodViewerData): { success: boolean; error?: string } {
    const result = this.map.init();
    if (!result.success) return result;

    // Render stats card overlay
    this.renderStatsCard(data.stats);

    // Render click info container
    this.setupClickHandler();

    // Add layers
    if (data.imagery_url) {
      this.map.addRasterLayer({
        name: "🛰️ Original Imagery",
        url: data.imagery_url,
        type: data.imagery_bounds ? "image_overlay" : "tile",
        bounds: data.imagery_bounds,
        opacity: 1.0,
      });
    }
    if (data.probability_url) {
      this.map.addRasterLayer({
        name: "🌡️ Flood Probability",
        url: data.probability_url,
        type: data.probability_bounds ? "image_overlay" : "tile",
        bounds: data.probability_bounds,
        opacity: 0.6,
        visible: false,
      });
    }
    if (data.flood_mask_url) {
      this.map.addRasterLayer({
        name: "💧 Flood Mask",
        url: data.flood_mask_url,
        type: data.flood_mask_bounds ? "image_overlay" : "tile",
        bounds: data.flood_mask_bounds,
        opacity: 0.7,
      });
    }
    if (data.aoi_geojson) {
      this.map.addGeoJSON(data.aoi_geojson, "📍 AOI Boundary", {
        color: NEXLYTICS_THEME.accent,
        fillOpacity: 0.05,
        weight: 2.5,
      });
    }
    if (data.flooded_polygons_geojson) {
      this.map.addGeoJSON(
        data.flooded_polygons_geojson,
        "💧 Flooded Polygons",
        {
          color: NEXLYTICS_THEME.danger,
          fillColor: NEXLYTICS_THEME.danger,
          fillOpacity: 0.4,
          weight: 1.5,
        }
      );
    }

    return { success: true };
  }

  /**
   * Render stats card overlay di kanan-bawah peta.
   */
  private renderStatsCard(stats?: FloodViewerData["stats"]) {
    if (!stats) return;
    const container = document.getElementById(this.options.containerId);
    if (!container) return;

    const card = document.createElement("div");
    card.id = this.statsContainerId;
    card.style.cssText = `
      position: absolute;
      bottom: 24px;
      left: 24px;
      z-index: 1000;
      background: ${NEXLYTICS_THEME.bgSurface};
      border: 1px solid ${NEXLYTICS_THEME.border};
      border-radius: 10px;
      padding: 14px 18px;
      min-width: 220px;
      font-family: 'Inter', sans-serif;
      box-shadow: 0 6px 24px rgba(0,0,0,0.4);
    `;
    card.innerHTML = `
      <div style="
        font-size: 9px;
        color: ${NEXLYTICS_THEME.textMuted};
        font-weight: 800;
        letter-spacing: 2px;
        margin-bottom: 8px;
      ">FLOOD CLASSIFICATION SUMMARY</div>
      <div style="display: flex; gap: 16px; flex-wrap: wrap;">
        <div>
          <div style="
            font-size: 9px; color: ${NEXLYTICS_THEME.textMuted};
            font-weight: 700; letter-spacing: 1.5px;
          ">FLOODED %</div>
          <div style="
            font-size: 22px;
            color: ${NEXLYTICS_THEME.danger};
            font-weight: 800;
          ">${stats.flooded_percentage.toFixed(2)}%</div>
        </div>
        ${stats.flooded_area_km2 !== undefined ? `<div>
          <div style="
            font-size: 9px; color: ${NEXLYTICS_THEME.textMuted};
            font-weight: 700; letter-spacing: 1.5px;
          ">AREA (km²)</div>
          <div style="
            font-size: 22px;
            color: ${NEXLYTICS_THEME.warning};
            font-weight: 800;
          ">${stats.flooded_area_km2.toFixed(2)}</div>
        </div>` : ""}
        <div>
          <div style="
            font-size: 9px; color: ${NEXLYTICS_THEME.textMuted};
            font-weight: 700; letter-spacing: 1.5px;
          ">PIXELS</div>
          <div style="
            font-size: 14px;
            color: ${NEXLYTICS_THEME.text};
            font-weight: 700;
            font-family: 'JetBrains Mono', monospace;
          ">${stats.flooded_pixels.toLocaleString()} / ${stats.total_pixels.toLocaleString()}</div>
        </div>
      </div>
    `;
    container.appendChild(card);
  }

  /**
   * Click handler — display lat/lon + flood class.
   */
  private setupClickHandler() {
    const container = document.getElementById(this.options.containerId);
    if (!container) return;

    const info = document.createElement("div");
    info.id = this.clickInfoContainerId;
    info.style.cssText = `
      position: absolute;
      top: 80px;
      left: 24px;
      z-index: 1000;
      background: ${NEXLYTICS_THEME.bgSurface};
      border: 1px solid ${NEXLYTICS_THEME.border};
      border-radius: 8px;
      padding: 12px 16px;
      min-width: 180px;
      font-family: 'JetBrains Mono', monospace;
      font-size: 11px;
      color: ${NEXLYTICS_THEME.text};
      box-shadow: 0 4px 16px rgba(0,0,0,0.4);
      display: none;
    `;
    info.innerHTML = `<div style="color: ${NEXLYTICS_THEME.textMuted};">Click on map for pixel info</div>`;
    container.appendChild(info);

    this.map.onClick((lat, lon) => {
      info.style.display = "block";
      info.innerHTML = `
        <div style="font-size: 9px; color: ${NEXLYTICS_THEME.textMuted}; font-weight: 800; letter-spacing: 1.5px; margin-bottom: 6px;">PIXEL INFO</div>
        <div>Lat: <span style="color: ${NEXLYTICS_THEME.accent};">${lat.toFixed(6)}</span></div>
        <div>Lon: <span style="color: ${NEXLYTICS_THEME.accent};">${lon.toFixed(6)}</span></div>
        <div style="margin-top: 6px; padding-top: 6px; border-top: 1px solid ${NEXLYTICS_THEME.border};">
          <span style="color: ${NEXLYTICS_THEME.textMuted};">Class:</span>
          <span style="color: ${NEXLYTICS_THEME.warning}; font-weight: 700;">PENDING</span>
          <div style="font-size: 9px; color: ${NEXLYTICS_THEME.textMuted}; margin-top: 2px;">
            (Wire to backend /api/geo/predict-flood-map for real classification)
          </div>
        </div>
      `;
    });
  }

  /**
   * Get raw map untuk customization.
   */
  getRawMap() {
    return this.map.getRawMap();
  }

  destroy() {
    this.map.destroy();
    const stats = document.getElementById(this.statsContainerId);
    if (stats) stats.remove();
    const info = document.getElementById(this.clickInfoContainerId);
    if (info) info.remove();
  }
}
