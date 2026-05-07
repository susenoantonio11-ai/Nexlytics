/**
 * TextClassificationReport - per-class metrics card style.
 */
import {
  NEXLYTICS_THEME,
  SEQUENTIAL_SCALE,
  colorFromScale,
  svgRoot,
  rect,
  text,
  formatPercent,
} from "../_shared";
import type { ClassificationResult } from "./types";

export interface ClassificationReportOptions {
  width?: number;
  title?: string;
}

export class TextClassificationReport {
  render(data: ClassificationResult, options: ClassificationReportOptions = {}): string {
    const width = options.width ?? 720;
    const title = options.title ?? "Text Classification Report";
    const m = data.metrics;
    const report = data.classification_report;

    // Per-class rows
    const classRows = data.classes.map((cls) => {
      const r = report[cls] || {};
      return {
        class: cls,
        precision: r.precision ?? 0,
        recall: r.recall ?? 0,
        f1: r["f1-score"] ?? 0,
        support: r.support ?? 0,
      };
    });

    const rowHeight = 38;
    const headerHeight = 110;
    const tableTop = headerHeight + 50;
    const tableHeight = classRows.length * rowHeight + 30;
    const height = headerHeight + 30 + tableHeight + 30;

    // Top metric cards
    const cardW = (width - 60) / 4;
    const cards = [
      { label: "Accuracy", value: m.accuracy, color: NEXLYTICS_THEME.accent },
      { label: "Precision", value: m.precision, color: NEXLYTICS_THEME.primaryAlt },
      { label: "Recall", value: m.recall, color: NEXLYTICS_THEME.primary },
      { label: "F1 (macro)", value: m.f1_macro, color: NEXLYTICS_THEME.secondary },
    ];
    let topCards = "";
    cards.forEach((c, i) => {
      const x = 20 + i * (cardW + 10);
      const y = headerHeight - 50;
      topCards += rect(x, y, cardW, 70, {
        fill: NEXLYTICS_THEME.bgElevated,
        stroke: c.color,
        "stroke-width": 1.5,
        rx: 8,
      });
      topCards += rect(x, y, cardW, 3, { fill: c.color, rx: 2 });
      topCards += text(x + 12, y + 22, c.label.toUpperCase(), {
        fill: NEXLYTICS_THEME.textMuted,
        "font-size": 10, "font-weight": 700, "letter-spacing": 1.5,
        "font-family": "Inter, sans-serif",
      });
      topCards += text(x + 12, y + 50, formatPercent(c.value), {
        fill: c.color,
        "font-size": 22, "font-weight": 800,
        "font-family": "Inter, sans-serif",
      });
    });

    // Table column headers
    const colX = { class: 30, precision: 240, recall: 360, f1: 470, support: 580 };
    let tableHeader = "";
    Object.entries(colX).forEach(([key, x]) => {
      tableHeader += text(x, tableTop - 6, key.toUpperCase(), {
        fill: NEXLYTICS_THEME.textMuted,
        "font-size": 10, "font-weight": 700, "letter-spacing": 1.5,
        "font-family": "Inter, sans-serif",
      });
    });

    // Table rows
    let tableBody = "";
    classRows.forEach((r, i) => {
      const y = tableTop + 14 + i * rowHeight;
      const stripe = i % 2 === 0 ? NEXLYTICS_THEME.bgElevated : NEXLYTICS_THEME.bgSurface;
      tableBody += rect(20, y - 14, width - 40, rowHeight - 4, { fill: stripe, rx: 4 });

      tableBody += text(colX.class, y + 4, r.class, {
        fill: NEXLYTICS_THEME.text,
        "font-size": 12, "font-weight": 700,
        "font-family": "Inter, sans-serif",
      });

      // Mini bars for precision/recall/f1
      [
        { value: r.precision, x: colX.precision, color: NEXLYTICS_THEME.primaryAlt },
        { value: r.recall, x: colX.recall, color: NEXLYTICS_THEME.primary },
        { value: r.f1, x: colX.f1, color: NEXLYTICS_THEME.secondary },
      ].forEach(({ value, x, color }) => {
        tableBody += rect(x, y - 4, 80, 8, { fill: NEXLYTICS_THEME.bgElevated, rx: 3 });
        tableBody += rect(x, y - 4, 80 * value, 8, { fill: color, opacity: 0.85, rx: 3 });
        tableBody += text(x, y + 16, value.toFixed(3), {
          fill: NEXLYTICS_THEME.text,
          "font-size": 10,
          "font-family": "Inter, sans-serif",
        });
      });

      tableBody += text(colX.support, y + 4, String(r.support), {
        fill: NEXLYTICS_THEME.text,
        "font-size": 12, "font-weight": 600,
        "font-family": "Inter, sans-serif",
      });
    });

    const header =
      text(20, 30, title, {
        fill: NEXLYTICS_THEME.text,
        "font-size": 18, "font-weight": 700,
        "font-family": "Inter, sans-serif",
      }) +
      text(20, 52, `Algorithm: ${data.algorithm} · ${data.n_classes} classes`, {
        fill: NEXLYTICS_THEME.textMuted,
        "font-size": 11,
        "font-family": "Inter, sans-serif",
      });

    const inner =
      rect(0, 0, width, height, { fill: NEXLYTICS_THEME.bg, rx: 12 }) +
      rect(10, 10, width - 20, height - 20, {
        fill: NEXLYTICS_THEME.bgSurface,
        stroke: NEXLYTICS_THEME.border,
        rx: 8,
      }) +
      header +
      topCards +
      tableHeader +
      tableBody;

    return svgRoot(width, height, inner);
  }
}
