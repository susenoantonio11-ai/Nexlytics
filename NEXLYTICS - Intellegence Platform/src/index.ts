/**
 * NEXLYTICS Frontend Entry Point
 * ===============================
 * Public API surface for browser/Node consumers.
 */

// AI Engine (browser-side rule-based pipeline)
export * from "./ai-engine";

// Backend API client
export { NexlyticsApiClient } from "./services/api-client";
export type {
  AuthResponse,
  BackendDataset,
  BackendColumn,
  BackendExperiment,
} from "./services/api-client";

// File parsing
export { UploadService } from "./services/upload-service";

// Local persistence
export { LocalStore, DatasetCache } from "./database";

// Endpoint catalog
export { API } from "./api";

// Shared types
export * from "./types";

// Domain visualizations (geospatial, NLP, health)
export * as Visualizations from "./visualizations";
