/**
 * Decision Engine
 * ===============
 * Orchestrator that combines:
 * - Profile information
 * - Anomaly results
 * - Forecast trends
 * - Model output
 * Into a unified decision with:
 * - Insight (what is happening)
 * - Possible causes (why)
 * - Recommendation (what to do)
 * - Risk level (how urgent)
 * - Confidence score
 *
 * Uses rule-based reasoning for MVP. Can be replaced by LLM-backed agent later.
 */
import type {
  DataProfile,
  ModelSelectionResult,
  AnomalyResult,
  ForecastResult,
  Decision,
  RiskLevel,
} from "../../types";

export interface DecisionContext {
  profile: DataProfile;
  modelSelection: ModelSelectionResult;
  modelMetrics?: Record<string, unknown>;
  anomalyResult?: AnomalyResult;
  forecastResult?: ForecastResult;
  targetColumn: string | null;
  affectedKpi?: string;
}

export class DecisionEngine {
  produce(ctx: DecisionContext): Decision {
    const causes: string[] = [];
    let insight = "";
    let recommendation = "";
    let riskLevel: RiskLevel = "low";
    let confidence = 0.5;
    let metricChangePct: number | undefined;

    // ===== ANOMALY-DRIVEN DECISION =====
    if (ctx.anomalyResult && ctx.anomalyResult.nAnomalies > 0) {
      const rate = ctx.anomalyResult.anomalyRate * 100;
      insight =
        `Detected ${ctx.anomalyResult.nAnomalies} anomalies (${rate.toFixed(1)}% of records). ` +
        `These deviate substantially from typical patterns observed in the data.`;

      if (rate > 5) {
        riskLevel = "high";
        causes.push("Unusually high anomaly rate suggests systemic data quality issue or genuine outlier event");
        causes.push("Possible fraud, data entry errors, or major operational disruption");
        recommendation =
          "Immediate investigation required. Review top anomalies, validate data sources, " +
          "and engage domain experts to determine root cause.";
      } else if (rate > 1) {
        riskLevel = "medium";
        causes.push("Moderate anomaly rate, within expected range for noisy data");
        causes.push("Possible isolated incidents requiring targeted review");
        recommendation =
          "Review the top anomalies in detail. Check whether they represent " +
          "fraud, errors, or legitimate edge cases.";
      } else {
        riskLevel = "low";
        causes.push("Low anomaly rate suggests normal background noise");
        recommendation =
          "Routine monitoring is sufficient. Log anomalies for trend analysis but no immediate action needed.";
      }
      confidence = 0.85;
    }
    // ===== FORECASTING-DRIVEN DECISION =====
    else if (ctx.forecastResult && ctx.forecastResult.forecast.length > 0) {
      const fc = ctx.forecastResult;
      const last = fc.historicalLast || 0;
      const future = fc.forecast[fc.forecast.length - 1].value || 0;
      const change = last !== 0 ? ((future - last) / last) * 100 : 0;
      metricChangePct = +change.toFixed(2);

      insight =
        `Forecast for next ${fc.forecast.length} periods shows ` +
        `${change >= 0 ? "an increase" : "a decrease"} of ${Math.abs(change).toFixed(1)}% ` +
        `compared to the latest observed value (${last}).`;

      if (Math.abs(change) > 20) {
        riskLevel = "high";
        causes.push(`Trend magnitude exceeds 20%, indicating significant momentum shift`);
        causes.push("Possible drivers: market change, seasonal effect, intervention impact");
        recommendation =
          "Plan operational adjustments aligned with the forecast direction. " +
          "Re-validate model assumptions monthly as new data arrives.";
      } else if (Math.abs(change) > 5) {
        riskLevel = "medium";
        causes.push("Moderate trend reflecting normal market dynamics");
        recommendation = "Monitor closely. Use forecast for tactical planning.";
      } else {
        riskLevel = "low";
        causes.push("Stable trend, no significant change expected");
        recommendation = "Continue current strategy. Re-forecast quarterly.";
      }
      confidence = fc.confidence;
    }
    // ===== MODEL QUALITY-DRIVEN DECISION =====
    else if (ctx.modelMetrics) {
      const metrics = ctx.modelMetrics;
      const r2 = (metrics.r2_test as number) || (metrics.r2 as number) || 0;
      const f1 = (metrics.f1 as number) || 0;

      if (ctx.modelSelection.task === "regression") {
        if (r2 > 0.7) {
          insight = `Model explains ${(r2 * 100).toFixed(0)}% of variance in '${ctx.targetColumn}'. Strong predictive performance.`;
          riskLevel = "low";
          recommendation =
            "Model is reliable for production use. Monitor drift over time.";
          confidence = r2;
        } else if (r2 > 0.4) {
          insight = `Moderate predictive performance (R² = ${r2.toFixed(2)}).`;
          riskLevel = "medium";
          causes.push("Some signal captured but room for improvement");
          recommendation = "Engineer additional features or collect more data.";
          confidence = 0.5;
        } else {
          insight = `Weak predictive performance (R² = ${r2.toFixed(2)}). Model may not generalize well.`;
          riskLevel = "high";
          causes.push("Insufficient signal in current features");
          causes.push("Possible non-linear relationships not captured");
          recommendation = "Reconsider feature set or try alternative models.";
          confidence = 0.3;
        }
      } else if (ctx.modelSelection.task === "classification") {
        if (f1 > 0.8) {
          insight = `Strong classification performance (F1 = ${f1.toFixed(2)}).`;
          riskLevel = "low";
          recommendation = "Suitable for production deployment.";
          confidence = f1;
        } else if (f1 > 0.6) {
          insight = `Moderate classification performance (F1 = ${f1.toFixed(2)}).`;
          riskLevel = "medium";
          recommendation = "Address class imbalance or improve features.";
          confidence = 0.6;
        } else {
          insight = `Low classification performance (F1 = ${f1.toFixed(2)}).`;
          riskLevel = "high";
          causes.push("Classes may not be separable with current features");
          recommendation = "Reconsider problem framing or gather more data.";
          confidence = 0.4;
        }
      }
    }
    // ===== FALLBACK: PROFILE-DRIVEN INSIGHT =====
    else {
      insight = `Dataset profiled: ${ctx.profile.nRows} rows × ${ctx.profile.nColumns} columns. Ready for modeling.`;
      recommendation = "Run an experiment to generate predictive insight.";
      confidence = 0.5;
    }

    return {
      insight,
      possibleCauses: causes,
      recommendation,
      riskLevel,
      confidence: +confidence.toFixed(3),
      affectedKpi: ctx.affectedKpi,
      metricChangePct,
    };
  }
}
