/**
 * Health visualization types.
 */

export interface PatientRiskMetrics {
  accuracy: number;
  precision: number;
  recall: number;
  f1: number;
  roc_auc?: number;
  pr_auc?: number;
  brier_score?: number;
  sensitivity?: number;
  specificity?: number;
  ppv?: number;
  npv?: number;
}

export interface PatientRiskResult {
  algorithm: string;
  n_classes: number;
  classes: string[];
  metrics: PatientRiskMetrics;
  confusion_matrix: number[][];
  calibration: {
    available: boolean;
    predicted_proba_bin?: number[];
    actual_rate_bin?: number[];
    interpretation?: string;
  };
}

export interface SurvivalPoint {
  time: number;
  survival: number;
  n_at_risk: number;
  n_events: number;
  n_censored?: number;
}

export interface SurvivalCurve {
  group: string;
  n_subjects: number;
  n_events: number;
  median_survival_time: number | null;
  max_followup_time: number;
  points: SurvivalPoint[];
}

export interface SurvivalResult {
  method: string;
  n_subjects: number;
  n_events: number;
  censoring_rate: number;
  curves: SurvivalCurve[];
  log_rank_test: {
    available: boolean;
    test_statistic?: number;
    p_value?: number;
    "significant_at_0.05"?: boolean;
    interpretation?: string;
  } | null;
}

export interface FeatureImportanceItem {
  feature: string;
  importance: number;
  normalized: number;
  clinical_unit: string | null;
  normal_range: number[] | null;
  clinical_context: string | null;
}

export interface FeatureImportanceResult {
  available: boolean;
  top_features: FeatureImportanceItem[];
  n_features_total: number;
}

export interface HealthAnomaly {
  patient_id: string;
  metric: string;
  value: number;
  normal_range: number[];
  unit: string | null;
  severity: "critical" | "warning" | "info";
  description: string;
  clinical_context: string | null;
}

export interface HealthAnomalyResult {
  n_patients: number;
  n_alerts_total: number;
  severity_counts: { critical: number; warning: number; info: number };
  n_patients_with_critical: number;
  n_patients_with_warning: number;
  alerts: HealthAnomaly[];
}

export interface RiskTierSummary {
  tier: string;
  color: string;
  intervention: string;
  lower_threshold: number;
  upper_threshold: number;
  n_patients: number;
  proportion: number;
}

export interface RiskStratificationResult {
  n_patients: number;
  tier_summary: RiskTierSummary[];
  tier_counts: Record<string, number>;
}

export interface ReadmissionResult extends PatientRiskResult {
  clinical_summary: string;
  intervention_recommendations: Array<{
    tier: string;
    intervention: string;
    details: string;
    expected_impact: string;
  }>;
}
