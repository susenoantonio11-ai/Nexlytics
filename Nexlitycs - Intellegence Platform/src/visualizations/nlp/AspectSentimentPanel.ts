/**
 * AspectSentimentPanel - per-aspect breakdown with sentiment proportion bars.
 */
import {
  NEXLYTICS_THEME,
  svgRoot,
  rect,
  text,
} from "../_shared";
import type { AspectSentimentResult } from "./types";

export interface AspectSentimentPanelOptions {
  width?: number;
  title?: string;
}

export class AspectSentimentPanel {
  render(data: AspectSentimentResult, options: AspectSentimentPanelOptions = {}): string {
    const width = options.width ?? 800;
    const rowHeight = 60;
    const headerHeight = 90;
    const aspects = data.aspect_summary;
    const height = headerHeight + aspects.length * rowHeight + 40;

    const title = options.title ?? "Aspect-Based Sentiment Analysis";

    if (aspects.length === 0) {
      return svgRoot(width, 200,
        rect(0, 0, width, 200, { fill: NEXLYTICS_THEME.bg, rx: 12 }) +
        text(width / 2, 100, "No aspect mentions detected", {
          fill: NEXLYTICS_THEME.textMuted, "text-anchor": "middle",
          "font-family": "Inter, sans-serif",
        })
      );
    }

    const labelW = 130;
    const countCol = 100;
    const polCol = 120;
    const barAreaX = labelW + countCol + polCol + 30;
    const barAreaWidth = width - barAreaX - 30;

    let body = "";
    aspects.forEach((a, idx) => {
      const y = headerHeight + idx * rowHeight;
      const stripe = idx % 2 === 0 ? NEXLYTICS_THEME.bgElevated : NEXLYTICS_THEME.bgSurface;
      body += rect(15, y, width - 30, rowHeight - 6, { fill: stripe, rx: 6 });

      // Aspect name
      body += text(20, y + 22, a.aspect.toUpperCase(), {
        fill: NEXLYTICS_THEME.text,
        "font-size": 13, "font-weight": 700, "letter-spacing": 1,
        "font-family": "Inter, sans-serif",
      });
      body += text(20, y + 40, `${a.n_total_mentions} mentions / ${a.n_documents_mentioning} docs`, {
        fill: NEXLYTICS_THEME.textMuted,
        "font-size": 10,
        "font-family": "Inter, sans-serif",
      });

      // Mention count
      body += text(labelW + 10, y + 30, String(a.n_total_mentions), {
        fill: NEXLYTICS_THEME.text,
        "font-size": 16, "font-weight": 800,
        "font-family": "Inter, sans-serif",
      });

      // Polarity score
      const polColor = a.average_polarity > 0.15 ? NEXLYTICS_THEME.success :
                       a.average_polarity < -0.15 ? NEXLYTICS_THEME.danger :
                       NEXLYTICS_THEME.textMuted;
      body += text(labelW + countCol + 10, y + 30, a.average_polarity.toFixed(3), {
        fill: polColor,
        "font-size": 14, "font-weight": 700,
        "font-family": "Inter, sans-serif",
      });
      body += text(labelW + countCol + 10, y + 46, a.overall_label.toUpperCase(), {
        fill: polColor,
        "font-size": 9, "font-weight": 600, "letter-spacing": 1,
        "font-family": "Inter, sans-serif",
      });

      // Stacked sentiment bar
      const total = a.label_breakdown.positive + a.label_breakdown.negative + a.label_breakdown.neutral;
      const barH = 22;
      const barY = y + 18;
      if (total > 0) {
        const posW = (a.label_breakdown.positive / total) * barAreaWidth;
        const neuW = (a.label_breakdown.neutral / total) * barAreaWidth;
        const negW = (a.label_breakdown.negative / total) * barAreaWidth;
        let cx = barAreaX;
        if (posW > 0) {
          body += rect(cx, barY, posW, barH, { fill: NEXLYTICS_THEME.success, opacity: 0.85, rx: 3 });
          cx += posW;
        }
        if (neuW > 0) {
          body += rect(cx, barY, neuW, barH, { fill: NEXLYTICS_THEME.textMuted, opacity: 0.55, rx: 3 });
          cx += neuW;
        }
        if (negW > 0) {
          body += rect(cx, barY, negW, barH, { fill: NEXLYTICS_THEME.danger, opacity: 0.85, rx: 3 });
        }
      }

      // Counts under bar
      body += text(barAreaX, barY + barH + 14,
        `+${a.label_breakdown.positive}  ·${a.label_breakdown.neutral}  −${a.label_breakdown.negative}`,
        {
          fill: NEXLYTICS_THEME.textMuted,
          "font-size": 10,
          "font-family": "Inter, sans-serif",
        }
      );
    });

    // Headers
    let columnHeaders = "";
    [
      { x: 20, label: "ASPECT" },
      { x: labelW + 10, label: "MENTIONS" },
      { x: labelW + countCol + 10, label: "POLARITY" },
      { x: barAreaX, label: "DISTRIBUTION (POS · NEU · NEG)" },
    ].forEach(({ x, label }) => {
      columnHeaders += text(x, headerHeight - 10, label, {
        fill: NEXLYTICS_THEME.textMuted,
        "font-size": 10, "font-weight": 700, "letter-spacing": 1.5,
        "font-family": "Inter, sans-serif",
      });
    });

    const header =
      text(20, 30, title, {
        fill: NEXLYTICS_THEME.text,
        "font-size": 18, "font-weight": 700,
        "font-family": "Inter, sans-serif",
      }) +
      text(20, 52, `${data.n_texts_analyzed} texts · ${aspects.length} aspects detected`, {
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
      columnHeaders +
      body;

    return svgRoot(width, height, inner);
  }
}
