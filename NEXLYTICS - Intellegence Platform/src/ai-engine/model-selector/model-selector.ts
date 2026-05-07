/**
 * Model Selector
 * ==============
 * Rule-based selection of best ML algorithm per dataset.
 *
 * Decision rules:
 * - Numerical target  -> Regression (RandomForest preferred)
 * - Categorical target -> Classification (RandomForest preferred)
 * - Boolean target     -> Classification (binary)
 * - Has datetime + user objective='forecast' -> Forecasting (ARIMA)
 * - User objective='detect_anomaly' -> Anomaly Detection (IsolationForest)
 *
 * Each candidate is scored by suitability for the dataset characteristics.
 *
 * Reference: Hutter, Kotthoff & Vanschoren (2019) - Automated ML
 */
import type {
  DataProfile,
  ColumnProfile,
  ModelCandidate,
  ModelSelectionResult,
  TaskType,
} from "../../types";

interface AlgorithmMeta {
  task: TaskType;
  library: string;
  strengths: string[];
  weaknesses: string[];
  minRows: number;
}

const ALGORITHMS: Record<string, AlgorithmMeta> = {
  random_forest_regressor: {
    task: "regression",
    library: "scikit-learn",
    strengths: [
      "Handles non-linear relationships",
      "Robust to outliers",
      "No feature scaling required",
      "Provides feature importance",
    ],
    weaknesses: ["Can overfit on tiny datasets", "Less interpretable than linear"],
    minRows: 50,
  },
  linear_regression: {
    task: "regression",
    library: "scikit-learn",
    strengths: ["Highly interpretable", "Fast", "Good baseline"],
    weaknesses: ["Assumes linearity", "Sensitive to outliers"],
    minRows: 30,
  },
  random_forest_classifier: {
    task: "classification",
    library: "scikit-learn",
    strengths: [
      "Handles non-linear boundaries",
      "Robust to noise",
      "Multi-class out-of-the-box",
      "Provides feature importance",
    ],
    weaknesses: ["Larger memory footprint"],
    minRows: 50,
  },
  logistic_regression: {
    task: "classification",
    library: "scikit-learn",
    strengths: ["Highly interpretable", "Fast", "Probability output"],
    weaknesses: ["Linear decision boundary", "Requires scaling"],
    minRows: 30,
  },
  isolation_forest: {
    task: "anomaly_detection",
    library: "scikit-learn",
    strengths: [
      "Effective on high-dimensional data",
      "No distribution assumption",
      "Linear time complexity",
    ],
    weaknesses: ["Can struggle with high-density anomalies"],
    minRows: 100,
  },
  arima: {
    task: "forecasting",
    library: "statsmodels",
    strengths: ["Strong theoretical foundation", "Confidence intervals", "Works with limited data"],
    weaknesses: ["Requires stationary series", "Sensitive to outliers"],
    minRows: 50,
  },
};

export class ModelSelector {
  select(
    profile: DataProfile,
    targetColumn: string,
    objective: "auto" | "predict" | "detect_anomaly" | "forecast" | "cluster" = "auto"
  ): ModelSelectionResult {
    const target = this.findColumn(profile, targetColumn);
    if (!target) {
      throw new Error(`Target column '${targetColumn}' not found in profile`);
    }

    const hasDatetime = profile.columns.some(
      (c) => c.inferredType === "datetime"
    );
    const nRows = profile.nRows;

    // 1. Decide task
    const { task, taskReason } = this.decideTask(target, hasDatetime, objective);

    // 2. Find candidate algorithms
    const candidates = Object.entries(ALGORITHMS)
      .filter(([_, meta]) => meta.task === task && nRows >= meta.minRows)
      .map(([name, meta]) => {
        const { score, reason } = this.scoreAlgorithm(name, meta, nRows);
        const cand: ModelCandidate = {
          algorithm: name,
          task: meta.task,
          library: meta.library,
          score,
          strengths: meta.strengths,
          weaknesses: meta.weaknesses,
        };
        (cand as any)._reason = reason;
        return cand;
      })
      .sort((a, b) => b.score - a.score);

    if (candidates.length === 0) {
      throw new Error(
        `No suitable algorithm for task '${task}' with ${nRows} rows`
      );
    }

    const selected = candidates[0];
    const alternatives = candidates.slice(1).map((c) => ({
      ...c,
      reasonRejected: `Lower overall score than selected. ${(c as any)._reason || ""}`,
    }));

    const reasoning =
      `${taskReason} ` +
      `Among algorithms suitable for this task, '${selected.algorithm}' was chosen ` +
      `because: ${(selected as any)._reason || "highest suitability"}. ` +
      `Key strengths: ${selected.strengths.slice(0, 2).join("; ")}.`;

    return {
      selectedModel: selected.algorithm,
      task,
      library: selected.library,
      reasoning,
      alternativesConsidered: alternatives,
      hyperparameters: this.defaultHyperparams(selected.algorithm, nRows),
      benefits: selected.strengths,
      limitations: selected.weaknesses,
    };
  }

  private findColumn(profile: DataProfile, name: string): ColumnProfile | null {
    return profile.columns.find((c) => c.name === name) || null;
  }

  private decideTask(
    target: ColumnProfile,
    hasDatetime: boolean,
    objective: string
  ): { task: TaskType; taskReason: string } {
    if (objective === "detect_anomaly") {
      return {
        task: "anomaly_detection",
        taskReason:
          "User explicitly requested anomaly detection. " +
          "Anomaly detection identifies data points deviating from expected patterns.",
      };
    }

    if (objective === "forecast" && hasDatetime) {
      return {
        task: "forecasting",
        taskReason:
          "User requested forecasting and the dataset has a datetime column. " +
          "Forecasting predicts future values from historical patterns.",
      };
    }

    if (objective === "cluster") {
      return {
        task: "clustering",
        taskReason: "User requested clustering for unsupervised grouping.",
      };
    }

    // AUTO mode
    const t = target.inferredType;
    if (t === "boolean" || (t === "categorical" && target.nUnique <= 20)) {
      return {
        task: "classification",
        taskReason:
          `Target '${target.name}' has ${target.nUnique} unique values (type: ${t}). ` +
          "This is a classification problem. " +
          "Reference: Hastie et al. (2009).",
      };
    }

    if (t === "numerical") {
      return {
        task: "regression",
        taskReason:
          `Target '${target.name}' is continuous numerical. ` +
          "Regression is appropriate for predicting continuous outcomes.",
      };
    }

    if (t === "categorical") {
      return {
        task: "classification",
        taskReason: `Target is categorical with ${target.nUnique} categories. ` +
          "Multi-class classification will be applied.",
      };
    }

    return {
      task: "regression",
      taskReason: "Could not confidently infer task. Defaulting to regression.",
    };
  }

  private scoreAlgorithm(
    name: string,
    meta: AlgorithmMeta,
    nRows: number
  ): { score: number; reason: string } {
    let score = 0.5;
    const reasons: string[] = [];

    if (name.includes("random_forest") && nRows > 200) {
      score += 0.2;
      reasons.push("Random Forest performs well on >200 rows due to ensemble robustness");
    } else if (name.includes("random_forest")) {
      score += 0.05;
    }

    if (name.includes("linear") || name.includes("logistic")) {
      if (nRows < 200) {
        score += 0.15;
        reasons.push("Linear models avoid overfitting on small datasets");
      } else {
        score += 0.05;
      }
    }

    if (name === "arima") {
      score += 0.2;
      reasons.push("ARIMA is reliable forecasting baseline without external dependencies");
    }

    if (name === "isolation_forest") {
      score += 0.1;
      reasons.push("Isolation Forest is effective for unsupervised anomaly detection");
    }

    return {
      score: Math.min(1, score),
      reason: reasons.join(". ") || "Standard suitability for this task.",
    };
  }

  private defaultHyperparams(algorithm: string, nRows: number): Record<string, unknown> {
    if (algorithm.includes("random_forest")) {
      return {
        n_estimators: 100,
        max_depth: null,
        min_samples_split: 2,
        min_samples_leaf: 1,
        random_state: 42,
      };
    }
    if (algorithm === "linear_regression") return { fit_intercept: true };
    if (algorithm === "logistic_regression") return { max_iter: 1000, random_state: 42 };
    if (algorithm === "isolation_forest")
      return { contamination: "auto", random_state: 42, n_estimators: 100 };
    if (algorithm === "arima") return { order: [1, 1, 1] };
    return {};
  }
}
