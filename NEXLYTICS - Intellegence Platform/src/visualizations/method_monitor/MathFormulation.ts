/**
 * MathFormulation - render math formulas dengan styling neon enterprise.
 *
 * Supports Unicode math symbols (Σ, μ, σ, ²) langsung tanpa KaTeX.
 * Output adalah HTML <code>-style block dengan dark theme.
 */
import { NEXLYTICS_THEME, escapeXml } from "../_shared";
import type { MathFormulation as MathDict } from "./types";

export interface MathFormulationOptions {
  inline?: boolean;
  showLabels?: boolean;
}

export class MathFormulation {
  /**
   * Render dictionary {label: formula} as styled HTML.
   * Returns HTML string suitable for innerHTML.
   */
  renderHtml(formulas: MathDict, options: MathFormulationOptions = {}): string {
    const showLabels = options.showLabels !== false;
    const rows = Object.entries(formulas).map(([key, formula]) => {
      const label = showLabels
        ? `<div style="
            color: ${NEXLYTICS_THEME.textMuted};
            font-size: 10px;
            font-weight: 700;
            letter-spacing: 1.5px;
            margin-bottom: 4px;
            font-family: 'Inter', sans-serif;
            text-transform: uppercase;
          ">${escapeXml(this.humanizeKey(key))}</div>`
        : "";
      return `
        <div style="margin-bottom: 14px;">
          ${label}
          <div style="
            background: ${NEXLYTICS_THEME.bgElevated};
            border-left: 3px solid ${NEXLYTICS_THEME.primary};
            padding: 10px 14px;
            font-family: 'JetBrains Mono', 'Courier New', monospace;
            font-size: 13px;
            color: ${NEXLYTICS_THEME.text};
            border-radius: 4px;
            overflow-x: auto;
            white-space: nowrap;
          ">${escapeXml(formula)}</div>
        </div>
      `;
    });
    return `<div style="margin: 8px 0;">${rows.join("")}</div>`;
  }

  /**
   * Render variables as definition list.
   */
  renderVariables(variables: Array<{ symbol: string; name: string; description: string }>): string {
    const items = variables.map((v) => `
      <div style="
        display: flex;
        align-items: flex-start;
        margin-bottom: 10px;
        padding: 8px 10px;
        background: ${NEXLYTICS_THEME.bgElevated};
        border-radius: 6px;
      ">
        <div style="
          min-width: 60px;
          font-family: 'JetBrains Mono', monospace;
          font-size: 14px;
          font-weight: 800;
          color: ${NEXLYTICS_THEME.accent};
          margin-right: 12px;
        ">${escapeXml(v.symbol)}</div>
        <div>
          <div style="
            color: ${NEXLYTICS_THEME.text};
            font-size: 12px;
            font-weight: 700;
            font-family: 'Inter', sans-serif;
          ">${escapeXml(v.name)}</div>
          <div style="
            color: ${NEXLYTICS_THEME.textMuted};
            font-size: 11px;
            margin-top: 2px;
            font-family: 'Inter', sans-serif;
          ">${escapeXml(v.description)}</div>
        </div>
      </div>
    `);
    return `<div>${items.join("")}</div>`;
  }

  private humanizeKey(key: string): string {
    return key.replace(/_/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
  }
}
