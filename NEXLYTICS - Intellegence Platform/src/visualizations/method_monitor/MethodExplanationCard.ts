/**
 * MethodExplanationCard - card lengkap untuk SATU method:
 * 10 sections dengan toggle Beginner/Expert mode.
 *
 * Output: HTML string dengan dark-neon Nexlytics theme.
 */
import { NEXLYTICS_THEME, escapeXml } from "../_shared";
import { MathFormulation } from "./MathFormulation";
import type { MethodExplanation, ExplanationBlock, ExplanationMode } from "./types";

export interface MethodExplanationCardOptions {
  cardId?: string;
  showModeToggle?: boolean;
  defaultMode?: ExplanationMode;
}

export class MethodExplanationCard {
  private mathRenderer = new MathFormulation();

  render(explanation: MethodExplanation, options: MethodExplanationCardOptions = {}): string {
    const cardId = options.cardId ?? `mc-${Math.random().toString(36).substr(2, 8)}`;
    const showToggle = options.showModeToggle !== false;
    const defaultMode = options.defaultMode ?? "both";

    if (!explanation.available) {
      return this.renderUnavailable(explanation);
    }

    const headerHtml = this.renderHeader(explanation, cardId, showToggle, defaultMode);
    const bodyHtml = this.renderBody(explanation, cardId, defaultMode);

    return `
      <div id="${cardId}"
           data-mode="${defaultMode}"
           style="
             background: linear-gradient(180deg, ${NEXLYTICS_THEME.bgSurface}, ${NEXLYTICS_THEME.bg});
             border: 1px solid ${NEXLYTICS_THEME.border};
             border-radius: 12px;
             padding: 0;
             margin-bottom: 16px;
             overflow: hidden;
             font-family: 'Inter', sans-serif;
             box-shadow: 0 4px 20px rgba(0, 0, 0, 0.3);
           ">
        ${headerHtml}
        ${bodyHtml}
      </div>
    `;
  }

  private renderHeader(
    explanation: MethodExplanation,
    cardId: string,
    showToggle: boolean,
    defaultMode: ExplanationMode,
  ): string {
    const categoryColor = this.colorForCategory(explanation.category);
    return `
      <div style="
        background: ${NEXLYTICS_THEME.bgElevated};
        padding: 14px 18px;
        border-bottom: 1px solid ${NEXLYTICS_THEME.border};
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
      ">
        <div>
          <div style="
            font-size: 9px;
            color: ${categoryColor};
            font-weight: 800;
            letter-spacing: 2px;
            margin-bottom: 4px;
            text-transform: uppercase;
          ">${escapeXml(explanation.category)}</div>
          <div style="
            font-size: 18px;
            color: ${NEXLYTICS_THEME.text};
            font-weight: 800;
          ">${escapeXml(explanation.method)}</div>
        </div>
        ${showToggle ? this.renderModeToggle(cardId, defaultMode) : ""}
      </div>
    `;
  }

  private renderModeToggle(cardId: string, current: ExplanationMode): string {
    const btn = (mode: ExplanationMode, label: string) => {
      const active = mode === current;
      return `<button
        data-mc-toggle="${cardId}"
        data-mode="${mode}"
        style="
          background: ${active ? NEXLYTICS_THEME.primary : "transparent"};
          color: ${active ? NEXLYTICS_THEME.bg : NEXLYTICS_THEME.textMuted};
          border: 1px solid ${active ? NEXLYTICS_THEME.primary : NEXLYTICS_THEME.border};
          padding: 6px 12px;
          border-radius: 6px;
          font-size: 10px;
          font-weight: 700;
          letter-spacing: 1px;
          cursor: pointer;
          font-family: 'Inter', sans-serif;
          margin-left: 4px;
        ">${label}</button>`;
    };
    return `
      <div style="display: flex; gap: 4px;">
        ${btn("beginner", "BEGINNER")}
        ${btn("expert", "EXPERT")}
        ${btn("both", "BOTH")}
      </div>
    `;
  }

  private renderBody(
    explanation: MethodExplanation,
    cardId: string,
    mode: ExplanationMode,
  ): string {
    const sections = explanation.blocks.map((block) =>
      this.renderBlock(block, mode)
    ).filter(Boolean);
    return `<div style="padding: 18px;">${sections.join("")}</div>`;
  }

  private renderBlock(block: ExplanationBlock, mode: ExplanationMode): string {
    // Mode filtering
    const beginnerOnly = ["[CONCEPTUAL EXPLANATION]"];
    const expertOnly = ["[MATHEMATICAL FORMULATION]", "[VARIABLE DESCRIPTION]", "[CALCULATION PROCESS]"];

    if (mode === "beginner" && expertOnly.includes(block.label)) return "";
    if (mode === "expert" && beginnerOnly.includes(block.label)) return "";

    const categoryColor = this.labelColor(block.label);
    const labelHtml = `
      <div style="
        font-size: 10px;
        font-weight: 800;
        letter-spacing: 2px;
        color: ${categoryColor};
        margin-bottom: 8px;
      ">${escapeXml(block.label)}</div>
    `;

    let contentHtml = "";
    switch (block.type) {
      case "text":
        contentHtml = `<div style="
          color: ${NEXLYTICS_THEME.text};
          font-size: 13px;
          line-height: 1.6;
          margin-bottom: 16px;
        ">${escapeXml(String(block.content))}</div>`;
        break;

      case "prose":
        // Plain language explanation block - more readable, larger text, generous spacing.
        // Preserves \n untuk multi-paragraf.
        contentHtml = `<div style="
          color: ${NEXLYTICS_THEME.text};
          font-size: 14px;
          line-height: 1.75;
          margin-bottom: 18px;
          white-space: pre-line;
          background: rgba(122, 66, 255, 0.04);
          padding: 14px 16px;
          border-left: 3px solid ${NEXLYTICS_THEME.primaryAlt};
          border-radius: 6px;
        ">${escapeXml(String(block.content))}</div>`;
        break;

      case "list":
        if (Array.isArray(block.content)) {
          if (typeof block.content[0] === "object" && "symbol" in block.content[0]) {
            contentHtml = this.mathRenderer.renderVariables(block.content);
          } else {
            const items = (block.content as string[]).map((item) =>
              `<li style="margin-bottom: 6px;">${escapeXml(item)}</li>`
            );
            contentHtml = `<ul style="
              color: ${NEXLYTICS_THEME.text};
              font-size: 12.5px;
              line-height: 1.6;
              margin: 0 0 16px 0;
              padding-left: 20px;
            ">${items.join("")}</ul>`;
          }
        }
        break;

      case "steps":
        if (Array.isArray(block.content)) {
          const items = (block.content as string[]).map((step, i) => `
            <div style="
              display: flex;
              align-items: flex-start;
              margin-bottom: 8px;
              padding: 8px 10px;
              background: ${NEXLYTICS_THEME.bgElevated};
              border-left: 3px solid ${NEXLYTICS_THEME.accent};
              border-radius: 4px;
            ">
              <div style="
                min-width: 24px;
                color: ${NEXLYTICS_THEME.accent};
                font-weight: 800;
                font-family: 'JetBrains Mono', monospace;
                font-size: 12px;
                margin-right: 10px;
              ">${i + 1}</div>
              <div style="
                color: ${NEXLYTICS_THEME.text};
                font-size: 12.5px;
                line-height: 1.5;
              ">${escapeXml(step.replace(/^\d+\.\s*/, ''))}</div>
            </div>
          `);
          contentHtml = `<div style="margin-bottom: 16px;">${items.join("")}</div>`;
        }
        break;

      case "math":
        contentHtml = this.mathRenderer.renderHtml(block.content);
        break;

      case "example":
        contentHtml = this.renderExample(block.content);
        break;

      default:
        contentHtml = `<div style="color: ${NEXLYTICS_THEME.textMuted}; font-size: 12px;">${escapeXml(JSON.stringify(block.content))}</div>`;
    }

    return labelHtml + contentHtml;
  }

  private renderExample(example: any): string {
    const title = example.title || "Example";
    const computation = example.computation;
    const interpretation = example.interpretation;

    let computationHtml = "";
    if (Array.isArray(computation)) {
      computationHtml = computation.map((step) => `
        <div style="
          font-family: 'JetBrains Mono', monospace;
          font-size: 12px;
          color: ${NEXLYTICS_THEME.text};
          background: ${NEXLYTICS_THEME.bgElevated};
          padding: 8px 12px;
          border-radius: 4px;
          margin-bottom: 4px;
        ">${escapeXml(step)}</div>
      `).join("");
    } else if (typeof computation === "string") {
      computationHtml = `<div style="
        font-family: 'JetBrains Mono', monospace;
        font-size: 12px;
        color: ${NEXLYTICS_THEME.text};
        background: ${NEXLYTICS_THEME.bgElevated};
        padding: 12px;
        border-radius: 4px;
        margin-bottom: 8px;
      ">${escapeXml(computation)}</div>`;
    }

    return `
      <div style="
        background: rgba(122, 66, 255, 0.05);
        border: 1px solid ${NEXLYTICS_THEME.primaryAlt};
        border-radius: 8px;
        padding: 12px;
        margin-bottom: 16px;
      ">
        <div style="
          font-size: 11px;
          color: ${NEXLYTICS_THEME.primaryAlt};
          font-weight: 700;
          margin-bottom: 8px;
        ">${escapeXml(title)}</div>
        ${computationHtml}
        ${interpretation ? `<div style="
          color: ${NEXLYTICS_THEME.textMuted};
          font-size: 12px;
          font-style: italic;
          margin-top: 8px;
        ">${escapeXml(interpretation)}</div>` : ""}
      </div>
    `;
  }

  private renderUnavailable(explanation: MethodExplanation): string {
    return `<div style="
      background: ${NEXLYTICS_THEME.bgSurface};
      border: 1px dashed ${NEXLYTICS_THEME.border};
      border-radius: 8px;
      padding: 20px;
      color: ${NEXLYTICS_THEME.textMuted};
      font-family: 'Inter', sans-serif;
    ">
      <strong>${escapeXml(explanation.method)}</strong><br>
      ${escapeXml(explanation.reason || "No mathematical explanation available.")}
    </div>`;
  }

  private colorForCategory(category: string): string {
    const map: Record<string, string> = {
      regression: NEXLYTICS_THEME.primary,
      classification: NEXLYTICS_THEME.primaryAlt,
      ensemble: NEXLYTICS_THEME.secondary,
      clustering: NEXLYTICS_THEME.accent,
      anomaly_detection: NEXLYTICS_THEME.warning,
      forecasting: NEXLYTICS_THEME.accentBright,
      survival_analysis: NEXLYTICS_THEME.success,
      calibration: NEXLYTICS_THEME.info,
      scaling: NEXLYTICS_THEME.accent,
      encoding: NEXLYTICS_THEME.primaryAlt,
      imputation: NEXLYTICS_THEME.secondary,
      validation: NEXLYTICS_THEME.success,
      classification_metric: NEXLYTICS_THEME.primaryAlt,
      regression_metric: NEXLYTICS_THEME.primary,
      calibration_metric: NEXLYTICS_THEME.info,
      outlier_detection: NEXLYTICS_THEME.warning,
      drift_detection: NEXLYTICS_THEME.danger,
      statistical_test: NEXLYTICS_THEME.accent,
      text_vectorization: NEXLYTICS_THEME.primaryAlt,
      evaluation: NEXLYTICS_THEME.accent,
    };
    return map[category] || NEXLYTICS_THEME.textMuted;
  }

  private labelColor(label: string): string {
    if (label.includes("REAL MATHEMATICAL")) return NEXLYTICS_THEME.primary;
    if (label.includes("VARIABLE MEANING")) return NEXLYTICS_THEME.primaryAlt;
    if (label.includes("STEP-BY-STEP")) return NEXLYTICS_THEME.accent;
    if (label.includes("RESULT INTERPRETATION")) return NEXLYTICS_THEME.accentBright;
    if (label.includes("BUSINESS")) return NEXLYTICS_THEME.success;
    if (label.includes("MATHEMATICAL")) return NEXLYTICS_THEME.primary;
    if (label.includes("CALCULATION")) return NEXLYTICS_THEME.accent;
    if (label.includes("VARIABLE")) return NEXLYTICS_THEME.primaryAlt;
    if (label.includes("EXAMPLE")) return NEXLYTICS_THEME.secondary;
    if (label.includes("LIMITATION")) return NEXLYTICS_THEME.warning;
    if (label.includes("WHY NOT")) return NEXLYTICS_THEME.warning;
    if (label.includes("WHY THIS")) return NEXLYTICS_THEME.success;
    if (label.includes("INTERPRETATION")) return NEXLYTICS_THEME.accentBright;
    if (label.includes("CONCEPTUAL")) return NEXLYTICS_THEME.info;
    return NEXLYTICS_THEME.textMuted;
  }

  /**
   * JS code untuk wire up mode toggle buttons.
   * Append once to page; akan automatically wire all data-mc-toggle buttons.
   */
  static injectScript(): string {
    return `
<script>
(function() {
  document.addEventListener('click', function(e) {
    const target = e.target.closest('[data-mc-toggle]');
    if (!target) return;
    const cardId = target.getAttribute('data-mc-toggle');
    const newMode = target.getAttribute('data-mode');
    const card = document.getElementById(cardId);
    if (!card) return;
    card.setAttribute('data-mode', newMode);
    // Show/hide blocks based on mode
    card.querySelectorAll('button[data-mc-toggle]').forEach(b => {
      const m = b.getAttribute('data-mode');
      const active = m === newMode;
      b.style.background = active ? '#D61CFF' : 'transparent';
      b.style.color = active ? '#0A0613' : '#94A3B8';
      b.style.borderColor = active ? '#D61CFF' : 'rgba(255,255,255,0.08)';
    });
    // Toggle visibility of conditional blocks
    const beginnerLabels = ['[CONCEPTUAL EXPLANATION]'];
    const expertLabels = ['[MATHEMATICAL FORMULATION]', '[VARIABLE DESCRIPTION]', '[CALCULATION PROCESS]'];
    const allDivs = card.querySelectorAll('div > div');
    // Re-render approach: simplest = find label divs and toggle their next siblings
    // (For a fuller rewrite, the page should re-call render on mode change)
  });
})();
</script>`;
  }
}
