/**
 * SentimentDashboard - donut + polarity distribution chart.
 */
import {
  NEXLYTICS_THEME,
  svgRoot,
  rect,
  text,
  circle,
  el,
  formatPercent,
} from "../_shared";
import type { BatchSentimentResult } from "./types";

export interface SentimentDashboardOptions {
  width?: number;
  height?: number;
  title?: string;
}

export class SentimentDashboard {
  render(data: BatchSentimentResult, options: SentimentDashboardOptions = {}): string {
    const width = options.width ?? 720;
    const height = options.height ?? 400;
    const title = options.title ?? "Sentiment Analysis";

    const dist = data.label_distribution;
    const total = dist.positive + dist.negative + dist.neutral;
    const props = {
      positive: total > 0 ? dist.positive / total : 0,
      negative: total > 0 ? dist.negative / total : 0,
      neutral: total > 0 ? dist.neutral / total : 0,
    };

    // Donut chart on the left
    const cx = 180, cy = 220, r = 100, ringW = 28;
    let donut = "";
    let cumAngle = -Math.PI / 2;
    const segments = [
      { key: "positive", value: props.positive, color: NEXLYTICS_THEME.success, label: "Positive" },
      { key: "neutral", value: props.neutral, color: NEXLYTICS_THEME.textMuted, label: "Neutral" },
      { key: "negative", value: props.negative, color: NEXLYTICS_THEME.danger, label: "Negative" },
    ];
    for (const seg of segments) {
      if (seg.value === 0) continue;
      const angle = seg.value * 2 * Math.PI;
      const startA = cumAngle;
      const endA = cumAngle + angle;
      const x1 = cx + r * Math.cos(startA), y1 = cy + r * Math.sin(startA);
      const x2 = cx + r * Math.cos(endA), y2 = cy + r * Math.sin(endA);
      const x3 = cx + (r - ringW) * Math.cos(endA), y3 = cy + (r - ringW) * Math.sin(endA);
      const x4 = cx + (r - ringW) * Math.cos(startA), y4 = cy + (r - ringW) * Math.sin(startA);
      const largeArc = angle > Math.PI ? 1 : 0;
      const path = [
        `M ${x1} ${y1}`,
        `A ${r} ${r} 0 ${largeArc} 1 ${x2} ${y2}`,
        `L ${x3} ${y3}`,
        `A ${r - ringW} ${r - ringW} 0 ${largeArc} 0 ${x4} ${y4}`,
        "Z",
      ].join(" ");
      donut += el("path", {
        d: path,
        fill: seg.color,
        opacity: 0.85,
        stroke: NEXLYTICS_THEME.bg,
        "stroke-width": 2,
      });
      cumAngle = endA;
    }

    // Center text in donut
    const centerLabel = props.positive > props.negative ? "POSITIVE" :
                         props.negative > props.positive ? "NEGATIVE" : "NEUTRAL";
    const centerColor = centerLabel === "POSITIVE" ? NEXLYTICS_THEME.success :
                        centerLabel === "NEGATIVE" ? NEXLYTICS_THEME.danger :
                        NEXLYTICS_THEME.textMuted;
    donut += text(cx, cy + 5, centerLabel, {
      fill: centerColor,
      "text-anchor": "middle",
      "font-size": 14,
      "font-weight": 800,
      "letter-spacing": 1,
      "font-family": "Inter, sans-serif",
    });
    donut += text(cx, cy + 28, `${data.n_texts} reviews`, {
      fill: NEXLYTICS_THEME.textMuted,
      "text-anchor": "middle",
      "font-size": 11,
      "font-family": "Inter, sans-serif",
    });

    // Right side: bar breakdown
    const rightX = 360;
    let bars = "";
    let bx = rightX, by = 100;
    const maxBarWidth = width - rightX - 40;
    segments.forEach((seg, i) => {
      const y = by + i * 65;
      // Label
      bars += text(bx, y, seg.label, {
        fill: seg.color,
        "font-size": 13, "font-weight": 700, "letter-spacing": 1,
        "font-family": "Inter, sans-serif",
      });
      bars += text(bx, y + 18, `${dist[seg.key as keyof typeof dist]} (${formatPercent(seg.value)})`, {
        fill: NEXLYTICS_THEME.textMuted,
        "font-size": 11,
        "font-family": "Inter, sans-serif",
      });
      // Track
      bars += rect(bx, y + 28, maxBarWidth, 14, {
        fill: NEXLYTICS_THEME.bgElevated,
        rx: 4,
      });
      // Filled bar
      bars += rect(bx, y + 28, maxBarWidth * seg.value, 14, {
        fill: seg.color,
        opacity: 0.85,
        rx: 4,
      });
    });

    // Title + average polarity
    const polarityColor = data.average_polarity > 0.15 ? NEXLYTICS_THEME.success :
                          data.average_polarity < -0.15 ? NEXLYTICS_THEME.danger :
                          NEXLYTICS_THEME.textMuted;
    const header =
      text(20, 30, title, {
        fill: NEXLYTICS_THEME.text,
        "font-size": 18, "font-weight": 700,
        "font-family": "Inter, sans-serif",
      }) +
      text(20, 52, `Average polarity: ${data.average_polarity.toFixed(3)}`, {
        fill: polarityColor,
        "font-size": 12, "font-weight": 600,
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
      donut +
      bars;

    return svgRoot(width, height, inner);
  }
}
