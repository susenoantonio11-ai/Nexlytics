/**
 * WordCloudChart - layout-based word cloud (no external library).
 * Uses spiral placement to position words.
 */
import {
  NEXLYTICS_THEME,
  CATEGORICAL_PALETTE,
  svgRoot,
  rect,
  text,
} from "../_shared";
import type { KeywordResult } from "./types";

export interface WordCloudOptions {
  width?: number;
  height?: number;
  title?: string;
  minFontSize?: number;
  maxFontSize?: number;
}

export class WordCloudChart {
  render(data: KeywordResult, options: WordCloudOptions = {}): string {
    const width = options.width ?? 720;
    const height = options.height ?? 460;
    const title = options.title ?? "Keyword Cloud";
    const minFs = options.minFontSize ?? 12;
    const maxFs = options.maxFontSize ?? 56;

    if (data.keywords.length === 0) {
      return svgRoot(width, height,
        rect(0, 0, width, height, { fill: NEXLYTICS_THEME.bg, rx: 12 }) +
        text(width / 2, height / 2, "No keywords", {
          fill: NEXLYTICS_THEME.textMuted, "text-anchor": "middle",
          "font-family": "Inter, sans-serif",
        })
      );
    }

    const cx = width / 2, cy = height / 2 + 20;
    const placed: Array<{ x: number; y: number; w: number; h: number }> = [];
    let cloud = "";

    // Sort by score descending
    const sorted = [...data.keywords].sort((a, b) => b.normalized_score - a.normalized_score);
    const maxScore = sorted[0]?.normalized_score || 1;

    sorted.slice(0, 60).forEach((kw, i) => {
      const fs = minFs + (maxFs - minFs) * Math.pow(kw.normalized_score / maxScore, 0.7);
      const color = CATEGORICAL_PALETTE[i % CATEGORICAL_PALETTE.length];
      const wWidth = kw.word.length * fs * 0.55;
      const wHeight = fs * 1.1;

      // Spiral placement
      let placed_ok = false;
      let radius = 0;
      let angle = 0;
      let x = cx, y = cy;
      const maxAttempts = 200;
      for (let a = 0; a < maxAttempts; a++) {
        angle += 0.5;
        radius += 1.5;
        x = cx + radius * Math.cos(angle) - wWidth / 2;
        y = cy + radius * Math.sin(angle);
        const collides = placed.some(
          p =>
            x < p.x + p.w + 4 &&
            x + wWidth + 4 > p.x &&
            y - wHeight < p.y + 4 &&
            y > p.y - p.h - 4
        );
        if (
          !collides &&
          x > 20 && x + wWidth < width - 20 &&
          y - wHeight > 50 && y < height - 20
        ) {
          placed_ok = true;
          break;
        }
      }
      if (!placed_ok) return;

      placed.push({ x, y, w: wWidth, h: wHeight });
      cloud += text(x + wWidth / 2, y, kw.word, {
        fill: color,
        "font-size": fs,
        "font-weight": fs > 28 ? 800 : fs > 18 ? 700 : 500,
        "text-anchor": "middle",
        "font-family": "Inter, sans-serif",
        opacity: 0.5 + 0.5 * (kw.normalized_score / maxScore),
      });
    });

    const header =
      text(20, 30, title, {
        fill: NEXLYTICS_THEME.text,
        "font-size": 18, "font-weight": 700,
        "font-family": "Inter, sans-serif",
      }) +
      text(20, 50, `${data.keywords.length} keywords · method: ${data.method}`, {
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
      cloud;

    return svgRoot(width, height, inner);
  }
}
