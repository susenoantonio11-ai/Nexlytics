/**
 * Method Monitor visualization types.
 */

export type ExplanationMode = "beginner" | "expert" | "both";

export type BlockType = "text" | "list" | "steps" | "math" | "example" | "prose";

export interface ExplanationBlock {
  label: string;            // e.g., "[METHOD]"
  type: BlockType;
  content: any;             // shape depends on type
}

export interface MethodExplanation {
  method: string;
  method_key?: string;
  category: string;
  available: boolean;
  mode: ExplanationMode;
  blocks: ExplanationBlock[];
  reason?: string;          // populated when available=false
}

export interface MethodMonitorStep {
  step: string;
  step_order: number;
  selected_method: string;
  why_chosen: string;
  why_not_alternatives?: Array<{ alternative: string; reason_rejected: string }>;
  benefits?: string[];
  limitations?: string[];
  goal_alignment?: string;
  duration_ms?: number;
  math_explanation?: MethodExplanation;
}

export interface VariableEntry {
  symbol: string;
  name: string;
  description: string;
}

export interface MathFormulation {
  [key: string]: string;
}
