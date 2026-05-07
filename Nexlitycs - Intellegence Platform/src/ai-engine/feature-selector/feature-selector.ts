/**
 * Feature Selector
 * ================
 * Selects feature variables (X) for the model based on:
 * 1. Not the target variable
 * 2. Acceptable missing rate (< 50%)
 * 3. Has variance (n_unique > 1)
 * 4. Relevant type (drop ID-like columns, text fields)
 * 5. Quality score per feature (combined indicator)
 */
import type {
  DataProfile,
  ColumnProfile,
  FeatureSelectionResult,
  SelectedFeature,
} from "../../types";

const NOISY_KEYWORDS = [
  "id",
  "uuid",
  "key",
  "code",
  "name",
  "email",
  "phone",
  "url",
  "comment",
  "description",
  "note",
];

export class FeatureSelector {
  /**
   * @param profile Output from DataProfiler
   * @param targetColumn Name of detected target Y (will be excluded)
   * @param maxFeatures Optional cap on number of features (default 50)
   */
  select(
    profile: DataProfile,
    targetColumn: string | null,
    maxFeatures: number = 50
  ): FeatureSelectionResult {
    const selected: SelectedFeature[] = [];
    const rejected: { name: string; reason: string }[] = [];

    for (const col of profile.columns) {
      const reason = this.evaluateColumn(col, targetColumn);
      if (reason === null) {
        const score = this.qualityScore(col);
        selected.push({
          name: col.name,
          type: col.inferredType,
          qualityScore: +score.toFixed(3),
          reasonIncluded: this.buildIncludeReason(col, score),
        });
      } else {
        rejected.push({ name: col.name, reason });
      }
    }

    // Sort by quality score, take top N
    selected.sort((a, b) => b.qualityScore - a.qualityScore);
    const finalSelected = selected.slice(0, maxFeatures);

    return {
      selected: finalSelected,
      rejected: [
        ...rejected,
        ...selected.slice(maxFeatures).map((f) => ({
          name: f.name,
          reason: `Capped at top ${maxFeatures} features by quality score`,
        })),
      ],
      totalAvailable: profile.columns.length,
    };
  }

  private evaluateColumn(
    col: ColumnProfile,
    targetColumn: string | null
  ): string | null {
    if (targetColumn && col.name === targetColumn) {
      return "Excluded: this is the target variable Y";
    }
    if (col.completenessPct < 50) {
      return `Excluded: too many missing values (${col.completenessPct.toFixed(1)}% complete, need >50%)`;
    }
    if (col.nUnique <= 1) {
      return "Excluded: no variance (only 1 unique value, useless for prediction)";
    }
    if (col.inferredType === "text") {
      return "Excluded: text column (free-form text needs special handling like NLP, not suitable for tabular ML in MVP)";
    }
    if (col.inferredType === "unknown") {
      return "Excluded: type could not be inferred reliably";
    }

    const nameLower = col.name.toLowerCase();
    for (const noisy of NOISY_KEYWORDS) {
      if (nameLower.includes(noisy)) {
        // Check if cardinality is too high (likely ID)
        if (col.nUnique > 0.9 * col.completenessPct * 0.01 * col.nUnique) {
          // Too high cardinality identifier
          return `Excluded: column name contains '${noisy}' and high cardinality suggests identifier`;
        }
      }
    }

    return null;
  }

  private qualityScore(col: ColumnProfile): number {
    let score = 0.5;

    // Completeness contribution
    score += (col.completenessPct / 100) * 0.3;

    // Type bonus
    if (col.inferredType === "numerical") score += 0.15;
    else if (col.inferredType === "categorical") score += 0.1;
    else if (col.inferredType === "boolean") score += 0.1;
    else if (col.inferredType === "datetime") score += 0.05;

    // Variance bonus (more unique values = more signal, up to a point)
    if (col.nUnique >= 2 && col.nUnique <= 50) score += 0.1;
    else if (col.nUnique > 50 && col.nUnique <= 200) score += 0.05;
    else if (col.nUnique > 200) score -= 0.1;

    return Math.max(0, Math.min(1, score));
  }

  private buildIncludeReason(col: ColumnProfile, score: number): string {
    const parts: string[] = [];
    parts.push(`${col.completenessPct.toFixed(1)}% complete`);
    parts.push(`${col.nUnique} unique values`);
    parts.push(`type: ${col.inferredType}`);
    return `Quality ${score.toFixed(2)}: ${parts.join(", ")}`;
  }
}
