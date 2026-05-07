/**
 * NLP visualization types.
 */

export interface SentimentResult {
  label: "positive" | "negative" | "neutral";
  polarity: number;
  confidence: number;
  n_positive: number;
  n_negative: number;
  n_total_tokens: number;
}

export interface BatchSentimentResult {
  n_texts: number;
  individual_results: SentimentResult[];
  label_distribution: { positive: number; negative: number; neutral: number };
  label_proportions: { positive: number; negative: number; neutral: number };
  average_polarity: number;
  method_explanation: string;
}

export interface KeywordItem {
  word: string;
  score: number;
  normalized_score: number;
  count?: number;
}

export interface KeywordResult {
  method: string;
  n_texts: number;
  keywords: KeywordItem[];
  method_explanation?: string;
}

export interface TopicWord {
  word: string;
  weight: number;
}

export interface Topic {
  topic_id: number;
  label: string;
  top_words: TopicWord[];
  auto_label: string;
}

export interface TopicResult {
  method: string;
  n_topics: number;
  topics: Topic[];
  topic_distribution: Record<string, number>;
  method_explanation: string;
}

export interface ClassificationResult {
  algorithm: string;
  n_classes: number;
  classes: string[];
  metrics: {
    accuracy: number;
    precision: number;
    recall: number;
    f1: number;
    f1_macro: number;
  };
  confusion_matrix: number[][];
  classification_report: Record<string, any>;
}

export interface AspectFinding {
  aspect: string;
  n_documents_mentioning: number;
  n_total_mentions: number;
  average_polarity: number;
  overall_label: string;
  label_breakdown: { positive: number; neutral: number; negative: number };
}

export interface AspectSentimentResult {
  n_texts_analyzed: number;
  aspect_summary: AspectFinding[];
}
