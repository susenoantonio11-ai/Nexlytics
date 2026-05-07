/**
 * NEXLYTICS AI Engine - Public API
 * =================================
 * Main exports for the client-side AI Engine.
 */

export { DataProfiler } from "./profiler";
export { TargetDetector } from "./target-detector";
export { FeatureSelector } from "./feature-selector";
export { ModelSelector } from "./model-selector";
export { AnomalyDetector } from "./anomaly-detector";
export { Forecaster } from "./forecasting";
export { DecisionEngine } from "./decision-engine";
export { ExplanationAgent } from "./explanation-agent";
export { NexlyticsPipeline, type PipelineOptions } from "./pipeline";

export * from "../types";
