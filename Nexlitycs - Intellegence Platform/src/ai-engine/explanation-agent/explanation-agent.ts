/**
 * Explanation Agent (Nexa)
 * ========================
 * Translates technical pipeline output into human-readable explanations.
 *
 * For MVP: rule-based templates.
 * For production: integrate with AI Agent API (OpenAI, Anthropic Claude, etc.)
 *                 to generate richer natural-language explanations.
 *
 * Output format follows Nexlytics spec:
 * [DATA SUMMARY]
 * [DETECTED TARGET VARIABLE]
 * [SELECTED METHOD]
 * [WHY THIS METHOD]
 * [WHY NOT OTHER METHODS]
 * [MODEL RESULT]
 * [INSIGHT]
 * [RECOMMENDATION]
 * [CONFIDENCE SCORE]
 *
 * Reference: Adadi & Berrada (2018) - Peeking Inside the Black-Box: A Survey on XAI
 */
import type {
  DataProfile,
  TargetDetectionResult,
  ModelSelectionResult,
  Decision,
  NexaInsight,
  MethodExplanation,
} from "../../types";

export interface ExplanationContext {
  profile: DataProfile;
  targetDetection: TargetDetectionResult;
  modelSelection: ModelSelectionResult;
  modelMetrics?: Record<string, unknown>;
  decision: Decision;
  goal: string;
}

export class ExplanationAgent {
  /**
   * Produce structured Nexa Insight (the canonical output format).
   */
  produceNexa(ctx: ExplanationContext): NexaInsight {
    const dataSummary = this.buildDataSummary(ctx.profile);
    const targetText = ctx.targetDetection.suggestedTarget || "Not detected";
    const method = ctx.modelSelection.selectedModel;
    const whyThis = this.buildWhyThis(ctx);
    const whyNot = this.buildWhyNot(ctx);
    const modelResult = this.buildModelResult(ctx);

    return {
      DATA_SUMMARY: dataSummary,
      DETECTED_TARGET_VARIABLE: targetText,
      SELECTED_METHOD: method,
      WHY_THIS_METHOD: whyThis,
      WHY_NOT_OTHER_METHODS: whyNot,
      MODEL_RESULT: modelResult,
      INSIGHT: ctx.decision.insight,
      RECOMMENDATION: ctx.decision.recommendation,
      CONFIDENCE_SCORE: ctx.decision.confidence.toFixed(2),
    };
  }

  /**
   * Build per-step explanation for the Method Monitor.
   */
  explainStep(
    step: string,
    method: string,
    ctx: ExplanationContext
  ): MethodExplanation {
    const goalAlignment = this.deriveGoalAlignment(step, ctx.goal);

    if (step === "profiling") {
      return {
        step,
        method,
        whyChosen:
          "Profiling is the foundational step before any modeling. " +
          "It produces the metadata used by all downstream components.",
        whyNotOthers:
          "There is no alternative for profiling. It always runs first.",
        benefits: [
          "Detects column types beyond simple dtype check",
          "Computes missing value statistics",
          "Generates summary used by all downstream steps",
        ],
        limitations: [
          "Heuristic rules may misclassify edge cases",
          "Datetime detection limited to common formats",
        ],
        goalAlignment,
      };
    }

    if (step === "target_detection") {
      return {
        step,
        method,
        whyChosen: ctx.targetDetection.reasoning,
        whyNotOthers: ctx.targetDetection.alternatives
          .map((a) => `${a.column}: scored ${a.score.toFixed(2)}, lower than top candidate`)
          .join("; ") || "No other significant candidates",
        benefits: [
          "Allows the system to begin supervised learning automatically",
          "Reduces user friction by removing manual specification",
        ],
        limitations: [
          "Heuristic-based; may miss domain-specific target conventions",
          "User can always override the suggestion",
        ],
        goalAlignment,
      };
    }

    if (step === "model_selection") {
      return {
        step,
        method,
        whyChosen: ctx.modelSelection.reasoning,
        whyNotOthers: ctx.modelSelection.alternativesConsidered
          .map((a) => `${a.algorithm}: ${a.reasonRejected || "lower score"}`)
          .join("; ") || "No alternatives available",
        benefits: ctx.modelSelection.benefits,
        limitations: ctx.modelSelection.limitations,
        goalAlignment,
      };
    }

    if (step === "decision") {
      return {
        step,
        method,
        whyChosen:
          "Decision Engine combines model output, anomaly signals, and forecast trends " +
          "into a single actionable recommendation with risk level.",
        whyNotOthers:
          "Other approaches would output raw metrics only, not aligned with " +
          "Nexlytics Explainable AI principle.",
        benefits: [
          "Combines multiple signals into one actionable output",
          "Provides risk level for prioritization",
          "Includes possible causes (root-cause hints)",
        ],
        limitations: [
          "Rule-based reasoning may miss subtle patterns",
          "Recommendations are templated, not deeply contextual",
        ],
        goalAlignment,
      };
    }

    return {
      step,
      method,
      whyChosen: "Standard pipeline step.",
      whyNotOthers: "No documented alternatives.",
      benefits: [],
      limitations: [],
      goalAlignment,
    };
  }

  private buildDataSummary(profile: DataProfile): string {
    const types = profile.summary.typeDistribution;
    const typeStr = Object.entries(types)
      .map(([t, n]) => `${n} ${t}`)
      .join(", ");
    return (
      `Profiled ${profile.nRows} rows × ${profile.nColumns} columns. ` +
      `Type distribution: ${typeStr}. ` +
      `Total missing: ${profile.summary.totalMissing}.`
    );
  }

  private buildWhyThis(ctx: ExplanationContext): string {
    return ctx.modelSelection.reasoning;
  }

  private buildWhyNot(ctx: ExplanationContext): string {
    if (!ctx.modelSelection.alternativesConsidered.length) {
      return "No alternative models were available for this task.";
    }
    return ctx.modelSelection.alternativesConsidered
      .slice(0, 3)
      .map(
        (a) =>
          `${a.algorithm}: ${a.reasonRejected || `scored ${a.score.toFixed(2)} (lower than selected)`}`
      )
      .join("; ");
  }

  private buildModelResult(ctx: ExplanationContext): string {
    if (!ctx.modelMetrics || Object.keys(ctx.modelMetrics).length === 0) {
      return "Model not yet trained. Metrics will be available after training completes.";
    }
    return Object.entries(ctx.modelMetrics)
      .filter(([_, v]) => typeof v === "number")
      .slice(0, 6)
      .map(([k, v]) => {
        const num = typeof v === "number" ? v : 0;
        return `${k}=${num.toFixed(3)}`;
      })
      .join(", ");
  }

  private deriveGoalAlignment(step: string, goal: string): string {
    const templates: Record<string, string> = {
      profiling:
        `Profiling provides foundational understanding of the dataset structure. This serves the goal '${goal}' by ensuring all subsequent decisions are grounded in factual data characteristics.`,
      target_detection:
        `Auto-detecting the target variable allows the system to immediately orient toward the prediction goal '${goal}'. Without a clear Y, no supervised learning is possible.`,
      feature_selection:
        `Selecting quality features directly impacts the predictive power of the model used to address goal '${goal}'.`,
      model_selection:
        `Choosing the right model directly impacts the quality of insights for goal '${goal}'. Selection matches model strengths to data characteristics.`,
      training:
        `Training fits the chosen model to the user's specific dataset, creating a personalized predictive engine.`,
      decision:
        `The decision step translates technical output into actionable guidance aligned with goal '${goal}'.`,
      evaluation:
        `Evaluation quantifies trustworthiness of the model, directly informing the confidence score the user sees.`,
    };
    return templates[step] || `This step contributes to the overall goal: ${goal}`;
  }
}
