/**
 * LeafletMap - TypeScript wrapper untuk Leaflet.js dengan dark-neon Nexlytics theme.
 *
 * Tidak bundle Leaflet — load dari CDN. Class ini orchestrate:
 * - Map initialization
 * - Base layer (dark theme)
 * - Raster layer (PNG tiles atau GeoTIFF via georaster-layer-for-leaflet)
 * - Overlay control
 * - Click handlers untuk pixel info
 */
import { NEXLYTICS_THEME } from "../_shared";

declare const L: any; // Leaflet loaded globally from CDN

export interface LeafletMapOptions {
  containerId: string;
  centerLat?: number;
  centerLon?: number;
  zoom?: number;
  baseTheme?: "dark" | "satellite";
}

export interface RasterLayerSpec {
  name: string;
  url: string;          // PNG tile URL atau direct GeoTIFF
  type?: "tile" | "geotiff" | "image_overlay";
  bounds?: [[number, number], [number, number]]; // for image overlay
  opacity?: number;
  visible?: boolean;
}

export class LeafletMap {
  private map: any = null;
  private layers: Map<string, any> = new Map();
  private layerControl: any = null;

  constructor(private options: LeafletMapOptions) {}

  /**
   * Initialize map. Must be called after L is loaded and container exists.
   */
  init(): { success: boolean; error?: string } {
    if (typeof L === "undefined") {
      return {
        success: false,
        error: "Leaflet belum di-load. Tambahkan: <script src='https://unpkg.com/leaflet/dist/leaflet.js'></script>",
      };
    }
    const container = document.getElementById(this.options.containerId);
    if (!container) {
      return { success: false, error: `Container #${this.options.containerId} not found` };
    }

    this.map = L.map(this.options.containerId, {
      center: [
        this.options.centerLat ?? -6.2,
        this.options.centerLon ?? 106.8,
      ],
      zoom: this.options.zoom ?? 11,
      zoomControl: true,
      attributionControl: true,
    });

    // Dark base layer (CartoDB Dark Matter)
    const darkBase = L.tileLayer(
      "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png",
      {
        attribution: "© CARTO © OpenStreetMap",
        maxZoom: 19,
      }
    );
    const satelliteBase = L.tileLayer(
      "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
      {
        attribution: "Tiles © Esri",
        maxZoom: 19,
      }
    );

    if (this.options.baseTheme === "satellite") {
      satelliteBase.addTo(this.map);
    } else {
      darkBase.addTo(this.map);
    }

    // Layer control with both bases
    this.layerControl = L.control.layers(
      {
        "🌑 Dark (Default)": darkBase,
        "🛰️ Satellite": satelliteBase,
      },
      {},
      { collapsed: false, position: "topright" }
    ).addTo(this.map);

    // Apply Nexlytics dark styling to controls
    this.applyDarkStyling();

    return { success: true };
  }

  /**
   * Add a raster overlay layer.
   * Supports: tile URLs, image overlays (PNG with bounds), or GeoTIFF (via georaster-layer-for-leaflet).
   */
  addRasterLayer(spec: RasterLayerSpec): { success: boolean; error?: string } {
    if (!this.map) return { success: false, error: "Map not initialized" };

    let layer: any;
    try {
      if (spec.type === "image_overlay" && spec.bounds) {
        layer = L.imageOverlay(spec.url, spec.bounds, {
          opacity: spec.opacity ?? 0.7,
        });
      } else {
        // Default: assume tile URL template
        layer = L.tileLayer(spec.url, {
          opacity: spec.opacity ?? 0.7,
          attribution: "Nexlytics raster layer",
        });
      }
      if (spec.visible !== false) {
        layer.addTo(this.map);
      }
      this.layers.set(spec.name, layer);
      // Add to layer control
      if (this.layerControl) {
        this.layerControl.addOverlay(layer, spec.name);
      }
      return { success: true };
    } catch (err: any) {
      return { success: false, error: err.message };
    }
  }

  /**
   * Add GeoJSON polygon (untuk AOI atau flood polygon).
   */
  addGeoJSON(
    geojson: any,
    name: string,
    style: { color?: string; fillColor?: string; fillOpacity?: number; weight?: number } = {},
  ): { success: boolean } {
    if (!this.map) return { success: false };
    const layer = L.geoJSON(geojson, {
      style: {
        color: style.color ?? NEXLYTICS_THEME.primary,
        fillColor: style.fillColor ?? NEXLYTICS_THEME.primary,
        fillOpacity: style.fillOpacity ?? 0.2,
        weight: style.weight ?? 2,
      },
    }).addTo(this.map);
    this.layers.set(name, layer);
    if (this.layerControl) this.layerControl.addOverlay(layer, name);
    return { success: true };
  }

  /**
   * Set bounding box / fit to AOI.
   */
  fitBounds(bounds: [[number, number], [number, number]]) {
    if (this.map) this.map.fitBounds(bounds);
  }

  /**
   * Click handler — get lat/lng on click.
   */
  onClick(callback: (lat: number, lon: number) => void) {
    if (!this.map) return;
    this.map.on("click", (e: any) => {
      callback(e.latlng.lat, e.latlng.lng);
    });
  }

  /**
   * Add marker dengan popup.
   */
  addMarker(lat: number, lon: number, popupHtml?: string) {
    if (!this.map) return;
    const marker = L.marker([lat, lon]).addTo(this.map);
    if (popupHtml) marker.bindPopup(popupHtml);
    return marker;
  }

  /**
   * Remove layer by name.
   */
  removeLayer(name: string): boolean {
    const layer = this.layers.get(name);
    if (layer && this.map) {
      this.map.removeLayer(layer);
      this.layers.delete(name);
      return true;
    }
    return false;
  }

  /**
   * Get raw Leaflet map instance untuk advanced customization.
   */
  getRawMap() {
    return this.map;
  }

  /**
   * Apply Nexlytics dark theme styling to Leaflet UI controls.
   */
  private applyDarkStyling() {
    const style = document.createElement("style");
    style.textContent = `
      .leaflet-control-layers,
      .leaflet-popup-content-wrapper,
      .leaflet-popup-tip {
        background: ${NEXLYTICS_THEME.bgSurface} !important;
        color: ${NEXLYTICS_THEME.text} !important;
        border: 1px solid ${NEXLYTICS_THEME.border} !important;
        font-family: 'Inter', sans-serif !important;
      }
      .leaflet-control-layers-list label {
        color: ${NEXLYTICS_THEME.text} !important;
        font-size: 12px !important;
      }
      .leaflet-control-zoom a {
        background: ${NEXLYTICS_THEME.bgSurface} !important;
        color: ${NEXLYTICS_THEME.text} !important;
        border: 1px solid ${NEXLYTICS_THEME.border} !important;
      }
      .leaflet-container {
        background: ${NEXLYTICS_THEME.bg} !important;
      }
      .leaflet-bar a {
        background: ${NEXLYTICS_THEME.bgElevated} !important;
        color: ${NEXLYTICS_THEME.text} !important;
        border-bottom: 1px solid ${NEXLYTICS_THEME.border} !important;
      }
      .leaflet-bar a:hover {
        background: ${NEXLYTICS_THEME.bgSurface} !important;
        color: ${NEXLYTICS_THEME.primary} !important;
      }
    `;
    document.head.appendChild(style);
  }

  destroy() {
    if (this.map) {
      this.map.remove();
      this.map = null;
    }
    this.layers.clear();
  }
}
