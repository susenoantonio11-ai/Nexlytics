# HEALTH DATA SCIENCE Domain - Nexlytics

Clinical analytics modules untuk patient risk prediction, survival analysis, readmission prediction, vital sign monitoring, dan risk stratification.

## Komponen

### Backend Python (`ml_engine/domains/health/`)

| Module | Fungsi |
|--------|--------|
| `PatientRiskPredictor` | Calibrated classifier (RF/LogReg + Platt scaling) untuk binary clinical risk |
| `SurvivalAnalyzer` | Kaplan-Meier survival curves + log-rank test |
| `ReadmissionPredictor` | 30/90-day readmission risk + intervention recommendations |
| `ClinicalFeatureImportance` | Feature importance dengan clinical context (normal range, unit) |
| `HealthAnomalyMonitor` | Vital sign + lab value abnormality detection |
| `RiskStratifier` | 4-tier percentile-based stratification (low/medium/high/critical) |

### Frontend Visualisasi (`src/visualizations/health/`)

| Component | Output |
|-----------|--------|
| `PatientRiskDashboard` | KPI cards (ROC-AUC, sensitivity, specificity, PPV, Brier) + calibration curve + confusion matrix |
| `SurvivalCurve` | Kaplan-Meier step plot dengan censoring ticks dan log-rank test |
| `ClinicalFeatureImportance` | Ranked features dengan clinical context (BMI normal range, BP units, etc.) |
| `ReadmissionPredictionPanel` | Clinical summary + 4-tier intervention recommendation cards |
| `HealthAnomalyMonitor` | Alert feed dengan severity (critical/warning/info) + per-patient flagging |
| `RiskStratificationChart` | Tier funnel visualization dengan intervention details |

## Sample Data

`sample_data/health/patient_records.csv` - 1200 patient records dengan vital signs (BP, HR, O2 sat, temp), lab values (glucose, HbA1c, creatinine, hemoglobin, WBC), demographics, comorbidities, length of stay, dan binary outcome `readmitted`. Plus survival analysis columns: `time_to_event_days`, `event_observed`.

## Critical Differentiator: Calibrated Probabilities

Patient risk model menggunakan **CalibratedClassifierCV dengan sigmoid (Platt scaling)** karena:
1. Clinical decisions menggunakan probability thresholds
2. 70% predicted risk harus translate ke 70% actual rate
3. Uncalibrated RF/XGBoost biased ke arah extreme probabilities (0/1)
4. Brier score + calibration curve untuk validate

## Clinical Reference Ranges

`CLINICAL_REFERENCES` di `clinical_feature_importance.py` berisi normal range untuk:
- Vital signs: BP (90-120/60-80), HR (60-100), O2 sat (95-100), temp (36.1-37.2), RR (12-20)
- Lab values: glucose (70-100), HbA1c (4-5.7), cholesterol (125-200), creatinine (0.6-1.2), hemoglobin (12-17), WBC (4500-11000)
- Demographics: BMI (18.5-24.9), age (0-120)
- Hospital metrics: LOS, prior admissions, n_medications

## CRISP-DM Mapping

- **Data Understanding**: clinical reference range checks, missing labs detection
- **Data Preparation**: median imputation untuk vitals (skewed), one-hot for diagnosis_category, RobustScaler if outliers
- **Modeling**: CalibratedClassifierCV(RandomForest, method='sigmoid', cv=5)
- **Evaluation**: ROC-AUC + PR-AUC + sensitivity/specificity + PPV/NPV + Brier score + calibration curve + log-rank test
- **Deployment**: realtime anomaly monitoring + risk stratification untuk care coordinator alerts

## Cara Pakai

```python
import pandas as pd
from ml_engine.domains.health import (
    PatientRiskPredictor, SurvivalAnalyzer, ReadmissionPredictor,
    HealthAnomalyMonitor, RiskStratifier,
)

df = pd.read_csv("sample_data/health/patient_records.csv")

# Risk prediction with calibration
risk = PatientRiskPredictor().fit_evaluate(
    df, target_column="readmitted",
    feature_columns=[c for c in df.columns if c not in
                     ["patient_id", "readmitted", "time_to_event_days", "event_observed"]],
)
print(f"ROC-AUC: {risk['metrics']['roc_auc']}, "
      f"Sensitivity: {risk['metrics']['sensitivity']}, "
      f"Brier: {risk['metrics']['brier_score']}")

# Survival analysis (gender comparison)
surv = SurvivalAnalyzer().kaplan_meier(
    df, time_column="time_to_event_days",
    event_column="event_observed", group_column="sex",
)
print(f"Log-rank p-value: {surv['log_rank_test']['p_value']}")

# Anomaly monitoring
anomalies = HealthAnomalyMonitor().detect(df, "patient_id")
print(f"Critical alerts: {anomalies['severity_counts']['critical']}")

# Risk stratification (after model is fit)
risk_scores = [...]  # predicted probabilities from calibrated model
strat = RiskStratifier().stratify(risk_scores, df["patient_id"].tolist())
```

## Why Each Method

| Decision | Choice | Why |
|----------|--------|-----|
| Classifier | RandomForest | Handles missing/mixed types, non-linear relations, feature importance |
| Calibration | Sigmoid (Platt) | Better than isotonic for small samples, smoother probability curve |
| Class weight | balanced | Most clinical outcomes are imbalanced (most patients are low-risk) |
| Imputation (numeric) | median | Robust to outliers (lab values often skewed) |
| Encoding | OneHot | Avoid ordinal misinterpretation of diagnosis categories |
| Survival | Kaplan-Meier | Non-parametric, handles censoring, clinical standard |
| Stratification | Percentile | Resource-aware: top 5% always gets most attention |
| Anomaly | Clinical thresholds | Aligns with how clinicians think; not statistical norms |

## Limitations & Cautions

- Calibration assumes test set matches deployment population - monitor drift
- Class imbalance compensation may bias probabilities; check decision threshold
- Heuristic feature importance biased toward high-cardinality features; use SHAP for individual-level explanation
- Clinical reference ranges simplified (don't account for age/sex/condition) - production should use evidence-based clinical decision support
- DOES NOT diagnose - decision support only, requires clinician validation

## Referensi Akademik

- Naylor et al. (2004) - Transitional care of older adults hospitalized with heart failure
- Kaplan & Meier (1958) - Nonparametric estimation from incomplete observations
- Cox (1972) - Regression models and life tables
- Platt (1999) - Probabilistic outputs for SVMs - sigmoid calibration
- Niculescu-Mizil & Caruana (2005) - Predicting good probabilities with supervised learning
- Lundberg & Lee (2017) - SHAP: A unified approach to interpreting model predictions
