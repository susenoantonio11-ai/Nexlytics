/**
 * Geospatial Research visualization types.
 */

export interface RasterMetadata {
  file_name: string;
  crs?: string;
  width?: number;
  height?: number;
  n_bands?: number;
  resolution_x?: number;
  resolution_y?: number;
  bounding_box?: {
    min_x: number; min_y: number; max_x: number; max_y: number;
  };
  bands?: BandSummary[];
  source?: string;
}

export interface BandSummary {
  band_id: number;
  band_name: string;
  min_value: number;
  max_value: number;
  mean_value: number;
  std_value: number;
  nodata_percentage?: number;
}

export interface SpectralIndexResult {
  name: string;
  formula?: string;
  purpose?: string;
  shape?: number[];
  stats: {
    min: number | null;
    max: number | null;
    mean: number | null;
    std: number | null;
  };
  interpretation_thresholds?: Record<string, string>;
}

export interface FloodClassificationSummary {
  method: string;
  n_flooded_pixels: number;
  n_total_pixels: number;
  flooded_percentage: number;
  flooded_area_km2?: number;
  threshold?: number;
}

export interface FloodEvaluationMetrics {
  accuracy: number;
  precision: number;
  recall: number;
  f1: number;
  f1_macro?: number;
  iou: number;
  iou_macro?: number;
  kappa: number;
  roc_auc?: number;
  confusion_matrix: number[][];
  interpretation?: {
    f1_grade: string;
    iou_grade: string;
    kappa_grade: string;
    deployment_ready: boolean;
    summary: string;
  };
}

export interface FeatureImportanceItem {
  feature: string;
  importance: number;
  rank: number;
}
