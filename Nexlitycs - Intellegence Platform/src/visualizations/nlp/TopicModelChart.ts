/**
 * TopicModelChart - vertical topic strip showing top words per topic.
 */
import {
  NEXLYTICS_THEME,
  CATEGORICAL_PALETTE,
  svgRoot,
  rect,
  text,
  formatCompact,
} from "../_shared";
import type { TopicResult } from "./types";

export interface TopicModelChartOptions {
  width?: number;
  height?: number;
  title?: string;
  topNWords?: number;
}

export class TopicModelChart {
  render(data: TopicResult, options: TopicModelChartOptions = {}): string {
    const width = options.width ?? 900;
    const topN = options.topNWords ?? 8;
    const cardWidth = (width - 40 - (data.n_topics - 1) * 12) / data.n_topics;
    const cardHeight = 80 + topN * 26;
    const headerHeight = 90;
    const height = options.height ?? headerHeight + cardHeight + 30;

    const title = options.title ?? `${data.method} Topics`;

    let cards = "";
    data.topics.forEach((topic, idx) => {
      const x = 20 + idx * (cardWidth + 12);
      const color = CATEGORICAL_PALETTE[idx % CATEGORICAL_PALETTE.length];
      const docCount = data.topic_distribution?.[String(topic.topic_id)] || 0;

      // Card background
      cards += rect(x, headerHeight, cardWidth, cardHeight, {
        fill: NEXLYTICS_THEME.bgSurface,
        stroke: color,
        "stroke-width": 1.5,
        rx: 8,
        opacity: 0.95,
      });
      // Top accent bar
      cards += rect(x, headerHeight, cardWidth, 4, {
        fill: color,
        rx: 2,
      });
      // Topic header
      cards += text(x + 12, headerHeight + 24, `Topic ${topic.topic_id}`, {
        fill: color,
        "font-size": 12, "font-weight": 800, "letter-spacing": 1,
        "font-family": "Inter, sans-serif",
      });
      cards += text(x + 12, headerHeight + 42, topic.auto_label, {
        fill: NEXLYTICS_THEME.text,
        "font-size": 11, "font-weight": 600,
        "font-family": "Inter, sans-serif",
      });
      cards += text(x + 12, headerHeight + 60, `${docCount} docs`, {
        fill: NEXLYTICS_THEME.textMuted,
        "font-size": 10,
        "font-family": "Inter, sans-serif",
      });

      // Top words with weight bars
      const words = topic.top_words.slice(0, topN);
      const maxW = words[0]?.weight || 1;
      words.forEach((w, i) => {
        const wy = headerHeight + 78 + i * 22;
        // Weight bar background
        cards += rect(x + 12, wy + 4, cardWidth - 24, 14, {
          fill: NEXLYTICS_THEME.bgElevated,
          rx: 3,
        });
        // Weight bar fill
        cards += rect(x + 12, wy + 4, (cardWidth - 24) * (w.weight / maxW), 14, {
          fill: color, opacity: 0.6, rx: 3,
        });
        // Word label
        cards += text(x + 16, wy + 14, w.word, {
          fill: NEXLYTICS_THEME.text,
          "font-size": 10, "font-weight": 600,
          "font-family": "Inter, sans-serif",
        });
      });
    });

    const header =
      text(20, 30, title, {
        fill: NEXLYTICS_THEME.text,
        "font-size": 18, "font-weight": 700,
        "font-family": "Inter, sans-serif",
      }) +
      text(20, 52, `${data.n_topics} topics · ${data.method}`, {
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
      cards;

    return svgRoot(width, height, inner);
  }
}
