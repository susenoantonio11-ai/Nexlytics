/**
 * Upload Service
 * ==============
 * Frontend dataset parsing - converts uploaded files (CSV, JSON) to Dataset
 * objects suitable for the AI Engine pipeline.
 *
 * Used in 2 modes:
 *   1. Preview mode: parse client-side for instant Profiler preview
 *   2. Production mode: send raw File to backend via api-client.uploadDataset()
 */
import type { Dataset } from "../types";

export class UploadService {
  /**
   * Parse a File object into a Dataset suitable for the AI Engine.
   * Supports: CSV (with header), JSON (array of objects)
   */
  async parseFile(file: File): Promise<Dataset> {
    const ext = file.name.split(".").pop()?.toLowerCase() || "";

    if (ext === "csv") {
      const text = await file.text();
      return this.parseCSV(text, file.name);
    }
    if (ext === "json") {
      const text = await file.text();
      return this.parseJSON(text, file.name);
    }
    if (ext === "xlsx" || ext === "xls") {
      throw new Error(
        "Excel files require backend processing. Please upload via /api/datasets/upload"
      );
    }
    throw new Error(`Unsupported file format: .${ext}`);
  }

  /**
   * Parse CSV text into Dataset.
   * Robust to commas inside quotes, but does not handle multi-line cells.
   */
  parseCSV(text: string, sourceName?: string): Dataset {
    const lines = text.split(/\r?\n/).filter((l) => l.trim().length > 0);
    if (lines.length === 0) throw new Error("CSV is empty");

    const header = this.parseCSVLine(lines[0]);
    const rows: Record<string, unknown>[] = [];

    for (let i = 1; i < lines.length; i++) {
      const values = this.parseCSVLine(lines[i]);
      if (values.length === 0) continue;
      const row: Record<string, unknown> = {};
      header.forEach((col, idx) => {
        row[col] = this.coerceValue(values[idx]);
      });
      rows.push(row);
    }

    return {
      rows,
      meta: {
        name: sourceName,
        source: "csv",
        uploadedAt: new Date().toISOString(),
      },
    };
  }

  /**
   * Parse JSON text. Expected: array of records with string keys.
   */
  parseJSON(text: string, sourceName?: string): Dataset {
    const parsed = JSON.parse(text);
    if (!Array.isArray(parsed)) {
      throw new Error("JSON must be an array of records");
    }
    return {
      rows: parsed,
      meta: {
        name: sourceName,
        source: "json",
        uploadedAt: new Date().toISOString(),
      },
    };
  }

  // ----- CSV parser helper -----
  private parseCSVLine(line: string): string[] {
    const out: string[] = [];
    let cur = "";
    let inQuote = false;
    for (let i = 0; i < line.length; i++) {
      const ch = line[i];
      if (ch === '"') {
        if (inQuote && line[i + 1] === '"') {
          cur += '"';
          i++;
        } else {
          inQuote = !inQuote;
        }
      } else if (ch === "," && !inQuote) {
        out.push(cur);
        cur = "";
      } else {
        cur += ch;
      }
    }
    out.push(cur);
    return out;
  }

  private coerceValue(raw: string): unknown {
    if (raw === undefined || raw === null) return null;
    const trimmed = raw.trim();
    if (trimmed === "" || trimmed.toLowerCase() === "null" || trimmed.toLowerCase() === "n/a") return null;
    // Try number
    const num = Number(trimmed);
    if (!isNaN(num) && trimmed !== "" && /^-?[\d.]+(?:[eE][-+]?\d+)?$/.test(trimmed)) {
      return num;
    }
    // Try boolean
    if (trimmed.toLowerCase() === "true") return true;
    if (trimmed.toLowerCase() === "false") return false;
    return trimmed;
  }
}
