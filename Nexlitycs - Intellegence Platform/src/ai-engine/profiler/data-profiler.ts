/**
 * Data Profiler - CRISP-DM Step 2: Data Understanding
 * ===================================================
 * Reads raw dataset rows and produces structured metadata:
 * - Column name & inferred type (numerical, categorical, datetime, text, boolean)
 * - Missing value count + completeness %
 * - Unique value count
 * - Sample values
 * - Basic statistics (mean, std, min, max, median for numeric; top values for categorical)
 *
 * Mirror of Python DataProfiler in ml_engine/profilers/data_profiler.py
 * Using rule-based heuristics suitable for client-side preview before backend call.
 */
import type {
  Dataset,
  ColumnProfile,
  ColumnType,
  ColumnStats,
  DataProfile,
} from "../../types";

const DATETIME_PATTERNS: RegExp[] = [
  /^\d{4}-\d{2}-\d{2}/,
  /^\d{2}\/\d{2}\/\d{4}/,
  /^\d{2}-\d{2}-\d{4}/,
  /^\d{4}\/\d{2}\/\d{2}/,
];

export class DataProfiler {
  profile(dataset: Dataset): DataProfile {
    const rows = dataset.rows;
    if (!rows || rows.length === 0) {
      throw new Error("Dataset cannot be empty");
    }

    const columnNames = Array.from(
      rows.reduce<Set<string>>((set, row) => {
        Object.keys(row).forEach((k) => set.add(k));
        return set;
      }, new Set())
    );

    const nRows = rows.length;
    const columns: ColumnProfile[] = columnNames.map((name, idx) =>
      this.profileColumn(rows, name, idx, nRows)
    );

    return {
      nRows,
      nColumns: columns.length,
      columns,
      summary: this.buildSummary(columns),
    };
  }

  private profileColumn(
    rows: Record<string, unknown>[],
    colName: string,
    position: number,
    totalRows: number
  ): ColumnProfile {
    const values = rows.map((r) => r[colName]);
    const nonNull = values.filter((v) => v !== null && v !== undefined && v !== "");
    const nMissing = totalRows - nonNull.length;
    const uniqueSet = new Set(nonNull.map((v) => String(v)));
    const nUnique = uniqueSet.size;
    const completenessPct = totalRows > 0
      ? +((nonNull.length / totalRows) * 100).toFixed(2)
      : 0;

    const inferredType = this.inferType(nonNull);
    const rawDtype = this.detectRawDtype(nonNull);
    const stats = this.computeStats(inferredType, nonNull);
    const sampleValues = nonNull.slice(0, 5);

    return {
      name: colName,
      position,
      inferredType,
      rawDtype,
      nMissing,
      nUnique,
      completenessPct,
      sampleValues,
      stats,
    };
  }

  private inferType(values: unknown[]): ColumnType {
    if (values.length === 0) return "unknown";

    // Check datetime first
    const stringSample = values.slice(0, 20).map((v) => String(v));
    if (this.looksLikeDatetime(stringSample)) return "datetime";

    // Check boolean
    const uniqueStrs = new Set(values.map((v) => String(v).toLowerCase()));
    if (uniqueStrs.size === 2) {
      const arr = Array.from(uniqueStrs);
      const boolLike = ["true", "false", "0", "1", "yes", "no", "y", "n"];
      if (arr.every((v) => boolLike.includes(v))) return "boolean";
    }
    if (values.every((v) => typeof v === "boolean")) return "boolean";

    // Check numeric
    const numericCount = values.reduce<number>((acc, v) => {
      const n = Number(v);
      return !isNaN(n) && isFinite(n) ? acc + 1 : acc;
    }, 0);
    if (numericCount / values.length > 0.95) return "numerical";

    // Check categorical vs text
    const totalUnique = new Set(values.map((v) => String(v))).size;
    const uniqueRatio = totalUnique / values.length;
    if (uniqueRatio < 0.05 && totalUnique <= 50) return "categorical";

    // Long string -> text
    const avgLen =
      values.reduce<number>((sum, v) => sum + String(v).length, 0) /
      values.length;
    if (avgLen > 50) return "text";

    return "categorical";
  }

  private looksLikeDatetime(samples: string[]): boolean {
    if (samples.length === 0) return false;
    let matchCount = 0;
    for (const s of samples) {
      if (DATETIME_PATTERNS.some((p) => p.test(s))) matchCount++;
    }
    return matchCount / samples.length > 0.8;
  }

  private detectRawDtype(values: unknown[]): string {
    if (values.length === 0) return "unknown";
    const first = values[0];
    if (typeof first === "number") return "number";
    if (typeof first === "boolean") return "boolean";
    if (first instanceof Date) return "datetime";
    return "string";
  }

  private computeStats(type: ColumnType, values: unknown[]): ColumnStats {
    const stats: ColumnStats = {};

    if (type === "numerical") {
      const nums = values
        .map((v) => Number(v))
        .filter((n) => !isNaN(n) && isFinite(n));
      if (nums.length > 0) {
        nums.sort((a, b) => a - b);
        stats.mean = +(nums.reduce((s, n) => s + n, 0) / nums.length).toFixed(4);
        stats.min = nums[0];
        stats.max = nums[nums.length - 1];
        stats.median = nums[Math.floor(nums.length / 2)];
        stats.q25 = nums[Math.floor(nums.length * 0.25)];
        stats.q75 = nums[Math.floor(nums.length * 0.75)];
        const variance =
          nums.reduce((sum, n) => sum + Math.pow(n - stats.mean!, 2), 0) /
          nums.length;
        stats.std = +Math.sqrt(variance).toFixed(4);
      }
    } else if (
      type === "categorical" ||
      type === "boolean" ||
      type === "text"
    ) {
      const counts = new Map<string, number>();
      for (const v of values) {
        const key = String(v);
        counts.set(key, (counts.get(key) || 0) + 1);
      }
      stats.topValues = Array.from(counts.entries())
        .sort((a, b) => b[1] - a[1])
        .slice(0, 5)
        .map(([value, count]) => ({ value, count }));
    }

    return stats;
  }

  private buildSummary(columns: ColumnProfile[]): DataProfile["summary"] {
    const typeDistribution: Record<string, number> = {};
    let totalMissing = 0;
    for (const col of columns) {
      typeDistribution[col.inferredType] =
        (typeDistribution[col.inferredType] || 0) + 1;
      totalMissing += col.nMissing;
    }
    return {
      typeDistribution,
      totalMissing,
      nNumerical: typeDistribution["numerical"] || 0,
      nCategorical: typeDistribution["categorical"] || 0,
      nDatetime: typeDistribution["datetime"] || 0,
      nText: typeDistribution["text"] || 0,
      nBoolean: typeDistribution["boolean"] || 0,
    };
  }
}
