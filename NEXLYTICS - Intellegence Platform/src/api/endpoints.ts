/**
 * API Endpoints Catalog
 * =====================
 * Single source of truth for backend endpoint paths.
 * Reused by api-client and any future server-side rendering.
 */
export const API = {
  // Auth
  AUTH_REGISTER: "/api/auth/register",
  AUTH_LOGIN: "/api/auth/login",
  AUTH_ME: "/api/auth/me",

  // Datasets
  DATASETS: "/api/datasets/",
  DATASET_UPLOAD: "/api/datasets/upload",
  DATASET_DETAIL: (id: number | string) => `/api/datasets/${id}`,
  DATASET_PREVIEW: (id: number | string, n = 10) =>
    `/api/datasets/${id}/preview?n_rows=${n}`,

  // Experiments
  EXPERIMENTS: "/api/experiments/",
  EXPERIMENT_RUN: "/api/experiments/run",
  EXPERIMENT_DETAIL: (id: number | string) => `/api/experiments/${id}`,
  EXPERIMENT_METHOD_MONITOR: (id: number | string) =>
    `/api/experiments/${id}/method-monitor`,
  EXPERIMENT_INSIGHTS: (id: number | string) =>
    `/api/experiments/${id}/insights`,

  // Realtime
  REALTIME_WS: "/api/realtime/ws",
} as const;

export type ApiEndpoint = typeof API;
