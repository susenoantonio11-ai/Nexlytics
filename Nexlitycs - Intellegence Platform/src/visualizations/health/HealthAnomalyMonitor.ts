/**
 * HealthAnomalyMonitor - alert-feed style visualization for clinical anomalies.
 */
import {
  NEXLYTICS_THEME,
  svgRoot,
  rect,
  text,
} from "../_shared";
import type { HealthAnomalyResult } from "./types";

export interface HealthAnomalyMonitorOptions {
  width?: number;
  title?: string;
  maxAlerts?: number;
}

export class HealthAnomalyMonitor {
  render(data: HealthAnomalyResult, options: HealthAnomalyMonitorOptions = {}): string {
    const width = options.width ?? 800;
    const maxAlerts = options.maxAlerts ?? 12;
    const alerts = data.alerts.slice(0, maxAlerts);

    const headerH = 90;
    const summaryH = 90;
    const alertH = 70;
    const height = headerH + summaryH + alerts.length * alertH + 40;

    const title = "Clinical Anomaly Monitor";

    // Summary cards
    const summaryCards = [
      {
        label: "Critical alerts", value: data.severity_counts.critical,
        color: NEXLYTICS_THEME.danger, sub: "Immediate attention",
      },
      {
        label: "Warnings", value: data.severity_counts.warning,
        color: NEXLYTICS_THEME.warning, sub: "Outside normal range",
      },
      {
        label: "Patients flagged", value: data.n_patients_with_critical + data.n_patients_with_warning,
        color: NEXLYTICS_THEME.primary,
        sub: `of ${data.n_patients} total`,
      },
      {
        label: "Total alerts", value: data.n_alerts_total,
        color: NEXLYTICS_THEME.accent, sub: "All severities",
      },
    ];

    const cardW = (width - 40 - 3 * 12) / 4;
    let summaryBlock = "";
    summaryCards.forEach((c, i) => {
      const x = 20 + i * (cardW + 12);
      const y = headerH;
      summaryBlock += rect(x, y, cardW, summaryH - 10, {
        fill: NEXLYTICS_THEME.bgElevated,
        stroke: c.color,
        "stroke-width": 1.5,
        rx: 8,
      });
      summaryBlock += rect(x, y, cardW, 4, { fill: c.color, rx: 2 });
      summaryBlock += text(x + 12, y + 22, c.label.toUpperCase(), {
        fill: NEXLYTICS_THEME.textMuted,
        "font-size": 10, "font-weight": 700, "letter-spacing": 1.5,
        "font-family": "Inter, sans-serif",
      });
      summaryBlock += text(x + 12, y + 50, String(c.value), {
        fill: c.color,
        "font-size": 24, "font-weight": 800,
        "font-family": "Inter, sans-serif",
      });
      summaryBlock += text(x + 12, y + 70, c.sub, {
        fill: NEXLYTICS_THEME.textMuted,
        "font-size": 10,
        "font-family": "Inter, sans-serif",
      });
    });

    // Alert feed
    let feed = "";
    const feedTopY = headerH + summaryH + 10;

    alerts.forEach((a, idx) => {
      const y = feedTopY + idx * alertH;
      const sevColor =
        a.severity === "critical" ? NEXLYTICS_THEME.danger :
        a.severity === "warning" ? NEXLYTICS_THEME.warning :
        NEXLYTICS_THEME.info;

      feed += rect(20, y, width - 40, alertH - 12, {
        fill: NEXLYTICS_THEME.bgElevated,
        stroke: sevColor,
        "stroke-width": a.severity === "critical" ? 1.5 : 1,
        rx: 8,
      });
      // Severity stripe
      feed += rect(20, y, 4, alertH - 12, { fill: sevColor, rx: 2 });

      // Severity icon (text label)
      feed += rect(40, y + 14, 70, 22, {
        fill: sevColor, opacity: 0.2, rx: 4,
      });
      feed += text(75, y + 30, a.severity.toUpperCase(), {
        fill: sevColor,
        "text-anchor": "middle",
        "font-size": 10, "font-weight": 800, "letter-spacing": 1.5,
        "font-family": "Inter, sans-serif",
      });

      // Patient ID
      feed += text(125, y + 30, `Patient ${a.patient_id}`, {
        fill: NEXLYTICS_THEME.text,
        "font-size": 13, "font-weight": 700,
        "font-family": "Inter, sans-serif",
      });

      // Description
      feed += text(40, y + 50, a.description, {
        fill: NEXLYTICS_THEME.textMuted,
        "font-size": 11,
        "font-family": "Inter, sans-serif",
      });

      // Value (right side)
      feed += text(width - 30, y + 30, String(a.value),
        {
          fill: sevColor,
          "text-anchor": "end",
          "font-size": 18, "font-weight": 800,
          "font-family": "Inter, sans-serif",
        }
      );
      feed += text(width - 30, y + 48, a.unit ? `${a.unit}` : "",
        {
          fill: NEXLYTICS_THEME.textMuted,
          "text-anchor": "end",
          "font-size": 10,
          "font-family": "Inter, sans-serif",
        }
      );
    });

    const header =
      text(20, 30, title, {
        fill: NEXLYTICS_THEME.text,
        "font-size": 18, "font-weight": 700,
        "font-family": "Inter, sans-serif",
      }) +
      text(20, 52, `Realtime alerts based on clinical reference ranges`, {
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
      summaryBlock +
      feed;

    return svgRoot(width, height, inner);
  }
}
