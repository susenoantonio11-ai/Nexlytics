/**
 * NEXLYTICS Pipeline Orchestrator (TypeScript)
 * =============================================
 * Combines all 8 AI Engine modules into one end-to-end flow:
 *
 * Upload Dataset
 *      ↓
 * Data Parser (handled by services/upload-service)
 *      ↓
 * Data Profiler
 *      ↓
 * Target Variable Detector
 *      ↓
 * Feature Selector
 *      ↓
 * Model Selector
 *      ↓
 * ML Runner (delegated to Python backend OR rule-based MVP)
 *      ↓
 * Decision Engine
 *      ↓
 * Explanation Agent
 *      ↓
 * Nexa Insight Output
 *
 * This pipeline runs entirely in the browser for instant preview.
 * For production model training (real sklearn), it delegates to the
 * Python FastAPI backend via services/api-client.
 */
import type {
  Dataset,
  PipelineResult,
  MethodMonitorStep,
} from "../types";

import { DataProfiler } from "./profiler";
import { TargetDetector } from "./target-detector";
import { FeatureSelector } from "./feature-selector";
import { ModelSelector } from "./model-selector";
import { AnomalyDetector } from "./anomaly-detector";
import { Forecaster } from "./forecasting";
import { DecisionEngine, type DecisionContext } from "./decision-engine";
import { ExplanationAgent, type ExplanationContext } from "./explanation-agent";

export interface PipelineOptions {
  goal?: string;
  targetColumn?: string;
  objective?: "auto" | "predict" | "detect_anomaly" | "forecast";
  /**
   * If true, runs anomaly detection in parallel with main flow.
   */
  enableAnomalyDetection?: boolean;
  /**
   * If true, runs forecasting (requires datetime column).
   */
  enableForecasting?: boolean;
  forecastPeriods?: number;
}

export class NexlyticsPipeline {
  private profiler = new DataProfiler();
  private targetDetector = new TargetDetector();
  private featureSelector = new FeatureSelector();
  private modelSelector = new ModelSelector();
  private anomalyDetector = new AnomalyDetector();
  private forecaster = new Forecaster();
  private decisionEngine = new DecisionEngine();
  private explanationAgent = new ExplanationAgent();

  private monitor: MethodMonitorStep[] = [];
  private stepCounter = 0;

  /**
   * Run the full client-side pipeline.
   * For production model training, call the Python backend separately
   * via services/api-client.runExperiment().
   */
  run(dataset: Dataset, options: PipelineOptions = {}): PipelineResult {
    const goal = options.goal || "Generate insight from dataset";
    this.monitor = [];
    this.stepCounter = 0;

    try {
      // STEP 1: Profile
      const t1 = Date.now();
      const profile = this.profiler.profile(dataset);
      this.logStep("profiling", "DataProfiler with heuristic type inference", {
        nRows: profile.nRows,
        nColumns: profile.nColumns,
      }, {
        typeDistribution: profile.summary.typeDistribution,
      }, Date.now() - t1, goal);

      // STEP 2: Target Detection
      const t2 = Date.now();
      const targetDetection = options.targetColumn
        ? this.manualTargetResult(options.targetColumn)
        : this.targetDetector.detect(profile);

      const target = targetDetection.suggestedTarget;
      this.logStep(
        "target_detection",
        target || "none",
        {},
        { target, confidence: targetDetection.confidence },
        Date.now() - t2,
        goal,
        targetDetection.reasoning,
        targetDetection.alternatives.map((a) => ({
          alternative: a.column,
          reasonRejected: `Score ${a.score.toFixed(2)}; lower than top candidate`,
        }))
      );

      if (!target) {
        return this.errorResult("Could not determine target variable", profile, goal);
      }

      // STEP 3: Feature Selection
      const t3 = Date.now();
      const featureSelection = this.featureSelector.select(profile, target);
      this.logStep(
        "feature_selection",
        `Selected ${featureSelection.selected.length} features`,
        { totalAvailable: featureSelection.totalAvailable },
        {
          selectedCount: featureSelection.selected.length,
          rejectedCount: featureSelection.rejected.length,
        },
        Date.now() - t3,
        goal,
        `Selected ${featureSelection.selected.length} features (out of ${featureSelection.totalAvailable}) based on completeness, variance, and type relevance.`
      );

      // STEP 4: Model Selection
      const t4 = Date.now();
      const modelSelection = this.modelSelector.select(
        profile,
        target,
        options.objective || "auto"
      );
      this.logStep(
        "model_selection",
        modelSelection.selectedModel,
        {},
        { task: modelSelection.task, library: modelSelection.library },
        Date.now() - t4,
        goal,
        modelSelection.reasoning,
        modelSelection.alternativesConsidered.map((a) => ({
          alternative: a.algorithm,
          reasonRejected: a.reasonRejected || "Lower score than selected",
        })),
        modelSelection.benefits,
        modelSelection.limitations
      );

      // STEP 5 (optional): Anomaly Detection
      let anomalyResult;
      if (options.enableAnomalyDetection) {
        const t5 = Date.now();
        anomalyResult = this.anomalyDetector.detect(dataset, profile);
        this.logStep(
          "anomaly_detection",
          anomalyResult.method,
          { totalRecords: anomalyResult.totalRecords },
          {
            nAnomalies: anomalyResult.nAnomalies,
            anomalyRate: anomalyResult.anomalyRate,
          },
          Date.now() - t5,
          goal
        );
      }

      // STEP 6 (optional): Forecasting
      let forecastResult;
      if (options.enableForecasting) {
        const t6 = Date.now();
        const dateCol = profile.columns.find((c) => c.inferredType === "datetime")?.name || null;
        if (dateCol) {
          forecastResult = this.forecaster.forecast(
            dataset,
            target,
            dateCol,
            options.forecastPeriods || 30
          );
          this.logStep(
            "forecasting",
            forecastResult.method,
            { dateColumn: dateCol, target },
            {
              periodsForecast: forecastResult.forecast.length,
              confidence: forecastResult.confidence,
            },
            Date.now() - t6,
            goal
          );
        }
      }

      // STEP 7: Decision Engine
      const t7 = Date.now();
      const decisionCtx: DecisionContext = {
        profile,
        modelSelection,
        anomalyResult,
        forecastResult,
        targetColumn: target,
        affectedKpi: target,
      };
      const decision = this.decisionEngine.produce(decisionCtx);
      this.logStep(
        "decision",
        "Rule-based DecisionEngine",
        {},
        {
          riskLevel: decision.riskLevel,
          confidence: decision.confidence,
        },
        Date.now() - t7,
        goal,
        "Decision Engine combines anomaly signals, forecast trends, and model quality into a unified recommendation."
      );

      // STEP 8: Explanation Agent
      const t8 = Date.now();
      const explanationCtx: ExplanationContext = {
        profile,
        targetDetection,
        modelSelection,
        decision,
        goal,
      };
      const nexaInsight = this.explanationAgent.produceNexa(explanationCtx);
      this.logStep(
        "explanation",
        "Rule-based Nexa Agent (MVP)",
        {},
        { confidenceScore: nexaInsight.CONFIDENCE_SCORE },
        Date.now() - t8,
        goal,
        "Nexa translates technical pipeline output into structured natural-language insight."
      );

      return {
        status: "success",
        goal,
        profile,
        targetDetection,
        featureSelection,
        modelSelection,
        anomalyResult,
        forecastResult,
        decision,
        nexaInsight,
        methodMonitor: this.monitor,
      };
    } catch (e: any) {
      return {
        status: "error",
        goal,
        profile: this.profiler.profile(dataset),
        targetDetection: {
          suggestedTarget: null,
          confidence: 0,
          reasoning: "Pipeline failed",
          alternatives: [],
          allScores: [],
        },
        featureSelection: { selected: [], rejected: [], totalAvailable: 0 },
        modelSelection: {
          selectedModel: "none",
          task: "regression",
          library: "n/a",
          reasoning: "Failed",
          alternativesConsidered: [],
          hyperparameters: {},
          benefits: [],
          limitations: [],
        },
        decision: {
          insight: "Pipeline error",
          possibleCauses: [String(e?.message || e)],
          recommendation: "Fix the error and retry",
          riskLevel: "high",
          confidence: 0,
        },
        nexaInsight: {
          DATA_SUMMARY: "",
          DETECTED_TARGET_VARIABLE: "",
          SELECTED_METHOD: "",
          WHY_THIS_METHOD: "",
          WHY_NOT_OTHER_METHODS: "",
          MODEL_RESULT: "",
          INSIGHT: "",
          RECOMMENDATION: "",
          CONFIDENCE_SCORE: "0.00",
        },
        methodMonitor: this.monitor,
        errorMessage: String(e?.message || e),
      };
    }
  }

  private logStep(
    step: string,
    method: string,
    inputSummary: Record<string, unknown>,
    outputSummary: Record<string, unknown>,
    durationMs: number,
    goal: string,
    whyChosen?: string,
    whyNotAlternatives: { alternative: string; reasonRejected: string }[] = [],
    benefits: string[] = [],
    limitations: string[] = []
  ) {
    this.stepCounter++;
    this.monitor.push({
      step,
      stepOrder: this.stepCounter,
      selectedMethod: method,
      whyChosen: whyChosen || `Standard step '${step}' executed.`,
      whyNotAlternatives,
      benefits,
      limitations,
      inputSummary,
      outputSummary,
      goalAlignment: `Step '${step}' contributes to: ${goal}`,
      durationMs,
      timestamp: new Date().toISOString(),
    });
  }

  private manualTargetResult(targetColumn: string) {
    return {
      suggestedTarget: targetColumn,
      confidence: 1,
      reasoning: `Target '${targetColumn}' was explicitly specified by the user.`,
      alternatives: [],
      allScores: [],
    };
  }

  private errorResult(msg: string, profile: any, goal: string): PipelineResult {
    return {
      status: "error",
      goal,
      profile,
      targetDetection: {
        suggestedTarget: null,
        confidence: 0,
        reasoning: msg,
        alternatives: [],
        allScores: [],
      },
      featureSelection: { selected: [], rejected: [], totalAvailable: 0 },
      modelSelection: {
        selectedModel: "none",
        task: "regression",
        library: "n/a",
        reasoning: msg,
        alternativesConsidered: [],
        hyperparameters: {},
        benefits: [],
        limitations: [],
      },
      decision: {
        insight: msg,
        possibleCauses: [],
        recommendation: "Verify dataset and try again",
        riskLevel: "medium",
        confidence: 0,
      },
      nexaInsight: {
        DATA_SUMMARY: "",
        DETECTED_TARGET_VARIABLE: "",
        SELECTED_METHOD: "",
        WHY_THIS_METHOD: "",
        WHY_NOT_OTHER_METHODS: "",
        MODEL_RESULT: "",
        INSIGHT: msg,
        RECOMMENDATION: "Verify dataset and try again",
        CONFIDENCE_SCORE: "0.00",
      },
      methodMonitor: this.monitor,
      errorMessage: msg,
    };
  }
}
