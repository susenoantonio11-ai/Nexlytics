/**
 * NLPConfusionMatrix - heatmap-style confusion matrix.
 */
import {
  NEXLYTICS_THEME,
  SEQUENTIAL_SCALE,
  colorFromScale,
  svgRoot,
  rect,
  text,
} from "../_shared";

export interface ConfusionMatrixData {
  classes: string[];
  matrix: number[][];
}

export interface ConfusionMatrixOptions {
  width?: number;
  height?: number;
  title?: string;
  normalize?: boolean;
}

export class NLPConfusionMatrix {
  render(data: ConfusionMatrixData, options: ConfusionMatrixOptions = {}): string {
    const width = options.width ?? 600;
    const height = options.height ?? 600;
    const title = options.title ?? "Confusion Matrix";
    const normalize = options.normalize ?? true;
    const n = data.classes.length;

    if (n === 0) {
      return svgRoot(width, height,
        rect(0, 0, width, height, { fill: NEXLYTICS_THEME.bg, rx: 12 }) +
        text(width / 2, height / 2, "No matrix data", {
          fill: NEXLYTICS_THEME.textMuted, "text-anchor": "middle",
          "font-family": "Inter, sans-serif",
        })
      );
    }

    const headerH = 80;
    const labelGutter = 100;
    const cellSize = Math.min(
      (width - labelGutter - 60) / n,
      (height - headerH - labelGutter - 60) / n,
    );
    const matrixOriginX = labelGutter + 30;
    const matrixOriginY = headerH + 40;

    // Compute display values
    let display: number[][] = data.matrix.map(row => [...row]);
    let maxValue = 0;
    if (normalize) {
      // Normalize per row (true label)
      display = data.matrix.map((row) => {
        const sum = row.reduce((a, b) => a + b, 0);
        return sum > 0 ? row.map(v => v / sum) : row.map(() => 0);
      });
      maxValue = 1;
    } else {
      maxValue = data.matrix.reduce((m, row) => Math.max(m, ...row), 0);
    }

    let cells = "";
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        const x = matrixOriginX + j * cellSize;
        const y = matrixOriginY + i * cellSize;
        const v = display[i][j];
        const color = colorFromScale(v, 0, maxValue, SEQUENTIAL_SCALE);

        cells += rect(x, y, cellSize - 2, cellSize - 2, {
          fill: color,
          opacity: 0.4 + 0.6 * (v / maxValue),
          rx: 4,
          stroke: i === j ? NEXLYTICS_THEME.accentBright : "none",
          "stroke-width": i === j ? 2 : 0,
        });
        const cellText = normalize
          ? (v * 100).toFixed(1) + "%"
          : String(data.matrix[i][j]);
        cells += text(x + cellSize / 2, y + cellSize / 2 + 4, cellText, {
          fill: v > 0.5 ? NEXLYTICS_THEME.bg : NEXLYTICS_THEME.text,
          "text-anchor": "middle",
          "font-size": Math.max(9, cellSize / 5),
          "font-weight": i === j ? 800 : 600,
          "font-family": "Inter, sans-serif",
        });
      }
    }

    // Class labels
    let labels = "";
    data.classes.forEach((cls, i) => {
      // Y axis (true)
      labels += text(
        matrixOriginX - 10,
        matrixOriginY + i * cellSize + cellSize / 2 + 4,
        cls,
        {
          fill: NEXLYTICS_THEME.text,
          "text-anchor": "end",
          "font-size": Math.max(10, cellSize / 5),
          "font-weight": 600,
          "font-family": "Inter, sans-serif",
        }
      );
      // X axis (predicted) - rotated for long labels
      const xCenter = matrixOriginX + i * cellSize + cellSize / 2;
      const yPos = matrixOriginY + n * cellSize + 18;
      labels += text(xCenter, yPos, cls, {
        fill: NEXLYTICS_THEME.text,
        "text-anchor": "middle",
        "font-size": Math.max(10, cellSize / 5),
        "font-weight": 600,
        "font-family": "Inter, sans-serif",
      });
    });

    // Axis titles
    labels += text(matrixOriginX + (n * cellSize) / 2, matrixOriginY + n * cellSize + 50,
      "PREDICTED", {
      fill: NEXLYTICS_THEME.textMuted,
      "text-anchor": "middle",
      "font-size": 10, "font-weight": 700, "letter-spacing": 1.5,
      "font-family": "Inter, sans-serif",
    });

    const header =
      text(20, 30, title, {
        fill: NEXLYTICS_THEME.text,
        "font-size": 18, "font-weight": 700,
        "font-family": "Inter, sans-serif",
      }) +
      text(20, 52, normalize ? "Normalized per true class (rows sum to 100%)" : "Raw counts", {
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
      cells +
      labels;

    return svgRoot(width, height, inner);
  }
}
