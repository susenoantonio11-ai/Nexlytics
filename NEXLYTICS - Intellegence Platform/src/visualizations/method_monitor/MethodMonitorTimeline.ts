/**
 * MethodMonitorTimeline - timeline view of all pipeline steps with their
 * mathematical explanations. Click a step to expand the full math card.
 */
import { NEXLYTICS_THEME, escapeXml } from "../_shared";
import { MethodExplanationCard } from "./MethodExplanationCard";
import type { MethodMonitorStep, ExplanationMode } from "./types";

export interface MethodMonitorTimelineOptions {
  title?: string;
  defaultMode?: ExplanationMode;
  expanded?: boolean;
}

export class MethodMonitorTimeline {
  private cardRenderer = new MethodExplanationCard();

  render(
    steps: MethodMonitorStep[],
    options: MethodMonitorTimelineOptions = {},
  ): string {
    const title = options.title ?? "Method Monitor — Mathematical Trace";
    const mode = options.defaultMode ?? "both";

    const stepsHtml = steps.map((step, idx) => this.renderStep(step, idx, mode)).join("");

    return `
      <div style="
        background: ${NEXLYTICS_THEME.bg};
        border-radius: 12px;
        padding: 24px;
        font-family: 'Inter', sans-serif;
      ">
        <div style="margin-bottom: 24px;">
          <div style="
            color: ${NEXLYTICS_THEME.text};
            font-size: 22px;
            font-weight: 800;
            margin-bottom: 6px;
          ">${escapeXml(title)}</div>
          <div style="
            color: ${NEXLYTICS_THEME.textMuted};
            font-size: 12px;
          ">${steps.length} pipeline steps · click step to view detail · toggle Beginner/Expert mode per step</div>
        </div>
        <div style="position: relative;">
          ${stepsHtml}
        </div>
      </div>
    `;
  }

  private renderStep(step: MethodMonitorStep, idx: number, mode: ExplanationMode): string {
    const isLast = false;
    const stepName = step.step.replace(/_/g, " ").toUpperCase();
    const duration = step.duration_ms ? `${step.duration_ms}ms` : "";

    const summaryHtml = `
      <div style="
        display: flex;
        align-items: stretch;
        margin-bottom: 12px;
        position: relative;
      ">
        <div style="
          width: 40px;
          flex-shrink: 0;
          display: flex;
          flex-direction: column;
          align-items: center;
          margin-right: 16px;
        ">
          <div style="
            width: 36px;
            height: 36px;
            border-radius: 50%;
            background: linear-gradient(135deg, ${NEXLYTICS_THEME.primary}, ${NEXLYTICS_THEME.secondary});
            color: ${NEXLYTICS_THEME.bg};
            display: flex;
            align-items: center;
            justify-content: center;
            font-weight: 800;
            font-size: 14px;
          ">${step.step_order}</div>
          ${!isLast ? `<div style="
            width: 2px;
            flex: 1;
            background: ${NEXLYTICS_THEME.border};
            margin-top: 4px;
          "></div>` : ""}
        </div>

        <div style="flex: 1;">
          <div style="
            background: ${NEXLYTICS_THEME.bgSurface};
            border: 1px solid ${NEXLYTICS_THEME.border};
            border-radius: 10px;
            padding: 14px 18px;
            margin-bottom: 12px;
          ">
            <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 6px;">
              <div style="
                color: ${NEXLYTICS_THEME.textMuted};
                font-size: 9px;
                font-weight: 700;
                letter-spacing: 2px;
              ">${escapeXml(stepName)}</div>
              ${duration ? `<div style="
                color: ${NEXLYTICS_THEME.accent};
                font-size: 10px;
                font-family: 'JetBrains Mono', monospace;
              ">${duration}</div>` : ""}
            </div>
            <div style="
              color: ${NEXLYTICS_THEME.text};
              font-size: 15px;
              font-weight: 700;
              margin-bottom: 6px;
            ">${escapeXml(step.selected_method)}</div>
            <div style="
              color: ${NEXLYTICS_THEME.textMuted};
              font-size: 11px;
              line-height: 1.5;
            ">${escapeXml(this.truncate(step.why_chosen, 200))}</div>
          </div>

          ${step.math_explanation && step.math_explanation.available
              ? this.cardRenderer.render(step.math_explanation, {
                  cardId: `mc-step-${step.step_order}`,
                  defaultMode: mode,
                })
              : `<div style="
                  color: ${NEXLYTICS_THEME.textDim};
                  font-size: 11px;
                  font-style: italic;
                  padding-left: 4px;
                  margin-bottom: 14px;
                ">No mathematical explanation available for this method.</div>`
          }
        </div>
      </div>
    `;

    return summaryHtml;
  }

  private truncate(s: string, max: number): string {
    return s.length <= max ? s : s.slice(0, max - 3) + "...";
  }
}
