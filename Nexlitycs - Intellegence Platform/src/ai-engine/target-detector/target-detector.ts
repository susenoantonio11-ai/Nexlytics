/**
 * Target Variable Detector
 * ========================
 * Heuristically detects the most likely Y (target) variable.
 *
 * Scoring factors:
 * 1. Column name keyword match (revenue, sales, profit, target, etc.)
 * 2. Type appropriateness (numerical/categorical/boolean preferred over datetime/text)
 * 3. Cardinality (avoid ID-like columns with all unique values)
 * 4. Completeness (Y must be mostly present)
 * 5. Position bonus (last column often is target)
 * 6. Anti-target penalty (id, name, email, etc.)
 *
 * Reference: AutoML literature - Hutter, Kotthoff & Vanschoren (2019)
 */
import type {
  DataProfile,
  ColumnProfile,
  TargetCandidate,
  TargetDetectionResult,
} from "../../types";

const TARGET_KEYWORDS = {
  high: [
    "target",
    "label",
    "y",
    "outcome",
    "result",
    "class",
    "total_amount",
    "total",
    "revenue",
    "sales_amount",
    "gross",
    "net",
    "profit",
    "income",
  ],
  medium: [
    "sales",
    "price",
    "expense",
    "churn",
    "default",
    "score",
    "rating",
    "conversion",
    "click",
    "purchase",
    "amount",
    "value",
    "demand",
    "quantity",
    "rate",
  ],
  low: ["status", "type", "category", "level", "tier", "count"],
};

const NOT_TARGET_KEYWORDS = [
  "id",
  "uuid",
  "key",
  "code",
  "name",
  "email",
  "phone",
  "address",
  "url",
  "description",
  "comment",
  "note",
  "created",
  "updated",
  "deleted",
  "timestamp",
  "is_suspect",
  "is_flag",
  "_flag",
  "_indicator",
];

export class TargetDetector {
  detect(profile: DataProfile): TargetDetectionResult {
    const cols = profile.columns;
    if (!cols || cols.length === 0) {
      return {
        suggestedTarget: null,
        confidence: 0,
        reasoning: "Dataset has no columns",
        alternatives: [],
        allScores: [],
      };
    }

    const scored: TargetCandidate[] = cols
      .map((col) => this.scoreColumn(col, cols))
      .sort((a, b) => b.score - a.score);

    const top = scored[0];
    const gap = scored.length > 1 ? top.score - scored[1].score : top.score;
    const confidence = Math.min(1, top.score * (0.5 + gap));

    return {
      suggestedTarget: top.score > 0.2 ? top.column : null,
      confidence: +confidence.toFixed(3),
      reasoning: this.buildReasoning(top, scored),
      alternatives: scored.slice(1, 4),
      allScores: scored,
    };
  }

  private scoreColumn(
    col: ColumnProfile,
    allColumns: ColumnProfile[]
  ): TargetCandidate {
    let score = 0;
    const factors: Record<string, number> = {};

    const nameLower = col.name.toLowerCase().trim();
    const colType = col.inferredType;
    const completeness = col.completenessPct / 100;

    // Anti-target check (negative score)
    for (const anti of NOT_TARGET_KEYWORDS) {
      if (nameLower.includes(anti)) {
        factors.antiTargetPenalty = -0.5;
        score -= 0.5;
        break;
      }
    }

    // Keyword match scoring
    let keywordScore = 0;
    for (const kw of TARGET_KEYWORDS.high) {
      if (
        nameLower === kw ||
        nameLower.includes(`_${kw}`) ||
        nameLower.includes(`${kw}_`)
      ) {
        keywordScore = Math.max(keywordScore, 0.6);
      }
    }
    for (const kw of TARGET_KEYWORDS.medium) {
      if (nameLower.includes(kw)) {
        keywordScore = Math.max(keywordScore, 0.4);
      }
    }
    for (const kw of TARGET_KEYWORDS.low) {
      if (nameLower.includes(kw)) {
        keywordScore = Math.max(keywordScore, 0.2);
      }
    }
    if (keywordScore > 0) {
      factors.keywordMatch = keywordScore;
      score += keywordScore;
    }

    // Type appropriateness
    let typeScore = 0;
    if (colType === "numerical") typeScore = 0.25;
    else if (colType === "categorical") typeScore = 0.2;
    else if (colType === "boolean") typeScore = 0.3;
    else if (colType === "datetime") typeScore = -0.3;
    else if (colType === "text") typeScore = -0.2;
    factors.typeAppropriateness = typeScore;
    score += typeScore;

    // Cardinality check
    // Only penalize for ID-like uniqueness when column name looks like an ID
    // (revenue/amount columns naturally have high uniqueness and should not be penalized)
    let cardinalityScore = 0;
    const nonMissing = col.nUnique + col.nMissing;
    const uniqueRatio = nonMissing > 0 ? col.nUnique / nonMissing : 0;
    const looksLikeId = NOT_TARGET_KEYWORDS.some((kw) => nameLower.includes(kw));

    if (col.nUnique <= 2 && (colType === "boolean" || colType === "categorical")) {
      cardinalityScore = 0.15;
    } else if (col.nUnique > 2 && col.nUnique <= 20 && colType === "categorical") {
      cardinalityScore = 0.1;
    } else if (
      uniqueRatio > 0.95 &&
      col.nUnique > 100 &&
      colType !== "numerical" &&
      looksLikeId
    ) {
      // High-cardinality non-numerical column with ID-like name = penalize
      cardinalityScore = -0.4;
    } else if (
      uniqueRatio > 0.95 &&
      col.nUnique > 100 &&
      keywordScore < 0.3 &&
      colType !== "numerical"
    ) {
      // High cardinality without strong keyword match (could still be ID-like)
      cardinalityScore = -0.2;
    }
    factors.cardinality = cardinalityScore;
    score += cardinalityScore;

    // Completeness penalty
    if (completeness < 0.5) {
      factors.completenessPenalty = -0.3;
      score -= 0.3;
    }

    // Position bonus
    if (col.position === allColumns.length - 1) {
      factors.lastColumnBonus = 0.1;
      score += 0.1;
    }

    score = Math.max(0, Math.min(1, score));

    return {
      column: col.name,
      score: +score.toFixed(3),
      type: col.inferredType,
      factors,
    };
  }

  private buildReasoning(
    top: TargetCandidate,
    allScored: TargetCandidate[]
  ): string {
    if (top.score < 0.2) {
      return (
        `No strong target candidate detected. The highest-scoring column ` +
        `'${top.column}' only achieved ${top.score.toFixed(2)} confidence. ` +
        `We recommend the user manually specify the target variable.`
      );
    }

    const parts: string[] = [
      `Suggested target variable: '${top.column}' (score: ${top.score.toFixed(2)}).`,
    ];

    if ((top.factors.keywordMatch || 0) > 0.4) {
      parts.push(
        "The column name strongly suggests a target variable based on " +
          "common naming conventions in machine learning datasets."
      );
    }

    if ((top.factors.typeAppropriateness || 0) > 0.2) {
      parts.push(
        `Its data type (${top.type}) is suitable for prediction tasks.`
      );
    }

    if ((top.factors.cardinality || 0) > 0) {
      parts.push("The cardinality matches typical target patterns.");
    }

    if ((top.factors.lastColumnBonus || 0) > 0) {
      parts.push(
        "It is positioned as the last column, a common convention for target variables."
      );
    }

    if (allScored.length > 1) {
      const second = allScored[1];
      parts.push(
        `Alternative candidate considered: '${second.column}' ` +
          `(score: ${second.score.toFixed(2)}).`
      );
    }

    return parts.join(" ");
  }
}
