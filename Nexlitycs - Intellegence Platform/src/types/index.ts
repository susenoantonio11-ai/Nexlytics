/**
 * NEXLYTICS Shared Types
 * =====================
 * Type definitions shared across the AI Engine pipeline.
 */

export type ColumnType =
  | "numerical"
  | "categorical"
  | "datetime"
  | "text"
  | "boolean"
  | "unknown";

export type TaskType =
  | "regression"
  | "classification"
  | "forecasting"
  | "anomaly_detection"
  | "clustering";

export type RiskLevel = "low" | "medium" | "high" | "critical";

export type Severity = "info" | "warning" | "critical";

/**
 * Raw dataset format (rows with column names as keys)
 */
export interface Dataset {
  rows: Record<string, unknown>[];
  meta?: {
    name?: string;
    source?: string;
    uploadedAt?: string;
  };
}

/**
 * Column-level statistical metadata produced by the Profiler
 */
export interface ColumnStats {
  mean?: number;
  std?: number;
  min?: number;
  max?: number;
  median?: number;
  q25?: number;
  q75?: number;
  topValues?: { value: string; count: number }[];
}

export interface ColumnProfile {
  name: string;
  position: number;
  inferredType: ColumnType;
  rawDtype: string;
  nMissing: number;
  nUnique: number;
  completenessPct: number;
  sampleValues: unknown[];
  stats: ColumnStats;
}

export interface DataProfile {
  nRows: number;
  nColumns: number;
  columns: ColumnProfile[];
  summary: {
    typeDistribution: Record<string, number>;
    totalMissing: number;
    nNumerical: number;
    nCategorical: number;
    nDatetime: number;
    nText: number;
    nBoolean: number;
  };
}

/**
 * Target Detector output
 */
export interface TargetCandidate {
  column: string;
  score: number;
  type: ColumnType;
  factors: Record<string, number>;
}

export interface TargetDetectionResult {
  suggestedTarget: string | null;
  confidence: number;
  reasoning: string;
  alternatives: TargetCandidate[];
  allScores: TargetCandidate[];
}

/**
 * Feature Selector output
 */
export interface SelectedFeature {
  name: string;
  type: ColumnType;
  qualityScore: number;
  reasonIncluded: string;
}

export interface FeatureSelectionResult {
  selected: SelectedFeature[];
  rejected: { name: string; reason: string }[];
  totalAvailable: number;
}

/**
 * Model Selector output
 */
export interface ModelCandidate {
  algorithm: string;
  task: TaskType;
  library: string;
  score: number;
  reasonRejected?: string;
  strengths: string[];
  weaknesses: string[];
}

export interface ModelSelectionResult {
  selectedModel: string;
  task: TaskType;
  library: string;
  reasoning: string;
  alternativesConsidered: ModelCandidate[];
  hyperparameters: Record<string, unknown>;
  benefits: string[];
  limitations: string[];
}

/**
 * Anomaly Detector output
 */
export interface AnomalyRecord {
  rowIndex: number;
  score: number;
  values: Record<string, unknown>;
  reason?: string;
}

export interface AnomalyResult {
  totalRecords: number;
  nAnomalies: number;
  anomalyRate: number;
  topAnomalies: AnomalyRecord[];
  method: string;
}

/**
 * Forecasting output
 */
export interface ForecastPoint {
  period: number;
  value: number | null;
  confidenceInterval?: [number, number];
}

export interface ForecastResult {
  method: string;
  forecast: ForecastPoint[];
  historicalLast: number | null;
  historicalMean: number | null;
  rmse?: number;
  confidence: number;
}

/**
 * Decision Engine output
 */
export interface Decision {
  insight: string;
  possibleCauses: string[];
  recommendation: string;
  riskLevel: RiskLevel;
  confidence: number;
  affectedKpi?: string;
  metricChangePct?: number;
}

/**
 * Explanation Agent output
 */
export interface MethodExplanation {
  step: string;
  method: string;
  whyChosen: string;
  whyNotOthers: string;
  benefits: string[];
  limitations: string[];
  goalAlignment: string;
}

/**
 * Final Nexa Insight output (matches spec format)
 */
export interface NexaInsight {
  DATA_SUMMARY: string;
  DETECTED_TARGET_VARIABLE: string;
  SELECTED_METHOD: string;
  WHY_THIS_METHOD: string;
  WHY_NOT_OTHER_METHODS: string;
  MODEL_RESULT: string;
  INSIGHT: string;
  RECOMMENDATION: string;
  CONFIDENCE_SCORE: string;
}

/**
 * Method Monitor entry - tracks every step
 */
export interface MethodMonitorStep {
  step: string;
  stepOrder: number;
  selectedMethod: string;
  whyChosen: string;
  whyNotAlternatives: { alternative: string; reasonRejected: string }[];
  benefits: string[];
  limitations: string[];
  inputSummary: Record<string, unknown>;
  outputSummary: Record<string, unknown>;
  goalAlignment: string;
  durationMs: number;
  timestamp: string;
}

/**
 * Pipeline-level result combining all stages
 */
export interface PipelineResult {
  status: "success" | "error";
  goal: string;
  profile: DataProfile;
  targetDetection: TargetDetectionResult;
  featureSelection: FeatureSelectionResult;
  modelSelection: ModelSelectionResult;
  anomalyResult?: AnomalyResult;
  forecastResult?: ForecastResult;
  decision: Decision;
  nexaInsight: NexaInsight;
  methodMonitor: MethodMonitorStep[];
  errorMessage?: string;
}
