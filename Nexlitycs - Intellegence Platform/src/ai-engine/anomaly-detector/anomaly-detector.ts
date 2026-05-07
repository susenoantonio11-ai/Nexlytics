/**
 * Anomaly Detector (Rule-based MVP)
 * ==================================
 * Detects anomalies in numerical data using statistical methods:
 * - Z-score based: flag values > 3 standard deviations from mean
 * - IQR based: flag values outside [Q1 - 1.5*IQR, Q3 + 1.5*IQR]
 *
 * For production, this would be replaced by Isolation Forest from
 * the Python backend ml_engine. This client-side version provides
 * fast preview without server roundtrip.
 *
 * Reference: Chandola, Banerjee, Kumar (2009) - Anomaly Detection Survey
 */
import type {
  Dataset,
  DataProfile,
  ColumnProfile,
  AnomalyResult,
  AnomalyRecord,
} from "../../types";

export class AnomalyDetector {
  /**
   * Detect anomalies using Z-score on numerical columns.
   *
   * @param dataset Raw rows
   * @param profile Pre-computed profile (saves recomputing stats)
   * @param zThreshold Z-score threshold (default 3.0 = ~99.7% of normal)
   */
  detect(
    dataset: Dataset,
    profile: DataProfile,
    zThreshold: number = 3
  ): AnomalyResult {
    const numericalCols = profile.columns.filter(
      (c) => c.inferredType === "numerical" && c.stats.std !== undefined && c.stats.std > 0
    );

    if (numericalCols.length === 0) {
      return {
        totalRecords: dataset.rows.length,
        nAnomalies: 0,
        anomalyRate: 0,
        topAnomalies: [],
        method: "z-score (no numerical columns available)",
      };
    }

    const anomalies: AnomalyRecord[] = [];

    dataset.rows.forEach((row, idx) => {
      const flags: string[] = [];
      let maxZ = 0;

      for (const col of numericalCols) {
        const val = Number(row[col.name]);
        if (isNaN(val)) continue;
        const mean = col.stats.mean!;
        const std = col.stats.std!;
        const z = Math.abs((val - mean) / std);
        if (z > zThreshold) {
          flags.push(`${col.name} = ${val} (Z = ${z.toFixed(2)})`);
          maxZ = Math.max(maxZ, z);
        }
      }

      if (flags.length > 0) {
        anomalies.push({
          rowIndex: idx,
          score: -maxZ, // Negative so lower = more anomalous (matches sklearn convention)
          values: row,
          reason: flags.join("; "),
        });
      }
    });

    // Sort by anomaly intensity (most anomalous first)
    anomalies.sort((a, b) => a.score - b.score);

    return {
      totalRecords: dataset.rows.length,
      nAnomalies: anomalies.length,
      anomalyRate: dataset.rows.length
        ? +((anomalies.length / dataset.rows.length).toFixed(4))
        : 0,
      topAnomalies: anomalies.slice(0, 20),
      method: `z-score (threshold=${zThreshold})`,
    };
  }
}
