/**
 * Equirectangular projection helper.
 * Maps lat/lon to SVG x/y based on bounding box.
 *
 * For MVP we use the simplest projection. For production-grade maps with
 * real GeoJSON polygons, integrate Leaflet or D3-geo.
 */
import type { BoundingBox } from "./types";

export interface ProjectionConfig {
  bbox: BoundingBox;
  width: number;
  height: number;
  padding?: number;
}

export class Equirectangular {
  bbox: BoundingBox;
  width: number;
  height: number;
  padding: number;

  constructor(cfg: ProjectionConfig) {
    this.bbox = cfg.bbox;
    this.width = cfg.width;
    this.height = cfg.height;
    this.padding = cfg.padding ?? 20;
  }

  toXY(lat: number, lon: number): { x: number; y: number } {
    const { min_lat, max_lat, min_lon, max_lon } = this.bbox;
    const innerW = this.width - 2 * this.padding;
    const innerH = this.height - 2 * this.padding;
    const x =
      this.padding + ((lon - min_lon) / (max_lon - min_lon || 1)) * innerW;
    // SVG y is inverted (top-down) - higher lat = lower y
    const y =
      this.padding + ((max_lat - lat) / (max_lat - min_lat || 1)) * innerH;
    return { x, y };
  }
}
