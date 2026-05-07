/**
 * Shared types for geospatial visualizations.
 */

export interface LatLon {
  lat: number;
  lon: number;
}

export interface BoundingBox {
  min_lat: number;
  max_lat: number;
  min_lon: number;
  max_lon: number;
  center_lat?: number;
  center_lon?: number;
}

export interface ChoroplethData {
  region: string;
  value: number;
}

export interface ChoroplethResult {
  agg_method: string;
  metric_column: string;
  region_column: string;
  n_regions: number;
  min_value: number;
  max_value: number;
  mean_value: number;
  regions: ChoroplethData[];
  top_5: ChoroplethData[];
  bottom_5: ChoroplethData[];
  method_explanation: string;
}

export interface HeatmapCell {
  lat: number;
  lon: number;
  intensity: number;
  raw_value: number;
}

export interface HeatmapResult {
  n_bins: number;
  bounding_box: BoundingBox;
  weight_column: string | null;
  max_intensity_value: number;
  cells: HeatmapCell[];
  smoothed: boolean;
  method_explanation: string;
}

export interface ClusterResult {
  cluster_id: number;
  n_points: number;
  centroid_lat: number;
  centroid_lon: number;
  spread_km: number;
}

export interface SpatialClusterResult {
  method: string;
  eps_km: number;
  n_clusters: number;
  n_outliers: number;
  outlier_rate: number;
  clusters: ClusterResult[];
  labels: number[];
  method_explanation: string;
}

export interface RegionPerformance {
  region: string;
  composite_score: number;
  rank: number;
  transaction_count: number;
  [key: string]: number | string;
}

export interface RegionPerformanceResult {
  n_regions: number;
  kpi_columns: string[];
  regions_ranked: RegionPerformance[];
  best_region: RegionPerformance;
  worst_region: RegionPerformance;
  method_explanation: string;
}

export interface MapPoint {
  lat: number;
  lon: number;
  label?: string;
  value?: number;
  category?: string;
}
