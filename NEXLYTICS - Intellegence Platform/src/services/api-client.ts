/**
 * API Client - Communication layer with Python FastAPI backend
 * =============================================================
 * Wraps all backend endpoints with type-safe TypeScript methods.
 *
 * Backend lives at /api/* (proxy or direct).
 * Authentication: JWT bearer token stored in localStorage.
 */

import type { Dataset } from "../types";

const DEFAULT_BASE_URL = "http://localhost:8000";
const TOKEN_STORAGE_KEY = "nexlytics_token";

export interface AuthResponse {
  access_token: string;
  token_type: string;
  user: {
    id: number;
    email: string;
    full_name: string | null;
    tier: "free" | "pro" | "enterprise";
    is_active: boolean;
    is_verified: boolean;
  };
}

export interface BackendDataset {
  id: number;
  name: string;
  original_filename: string | null;
  file_format: string | null;
  file_size_bytes: number | null;
  n_rows: number | null;
  n_columns: number | null;
  suggested_target: string | null;
  target_confidence: number | null;
  target_reasoning: string | null;
  status: string;
  created_at: string;
  columns: BackendColumn[];
}

export interface BackendColumn {
  name: string;
  inferred_type: string;
  n_missing: number;
  n_unique: number;
  completeness_pct: number;
  is_potential_target: boolean;
  target_score: number | null;
  stats: Record<string, unknown> | null;
}

export interface BackendExperiment {
  id: number;
  name: string | null;
  target_variable: string | null;
  model_type: string | null;
  selected_algorithm: string | null;
  status: string;
  confidence_score: number | null;
  metrics: Record<string, unknown> | null;
  selection_reasoning: string | null;
  created_at: string;
}

export class NexlyticsApiClient {
  constructor(private baseUrl: string = DEFAULT_BASE_URL) {}

  // ============================================================
  // AUTH
  // ============================================================
  async register(email: string, password: string, fullName?: string): Promise<AuthResponse> {
    const res = await this.post<AuthResponse>("/api/auth/register", {
      email,
      password,
      full_name: fullName,
    });
    this.saveToken(res.access_token);
    return res;
  }

  async login(email: string, password: string): Promise<AuthResponse> {
    const res = await this.post<AuthResponse>("/api/auth/login", {
      email,
      password,
    });
    this.saveToken(res.access_token);
    return res;
  }

  async getMe() {
    return this.get<AuthResponse["user"]>("/api/auth/me", true);
  }

  logout() {
    if (typeof localStorage !== "undefined") {
      localStorage.removeItem(TOKEN_STORAGE_KEY);
    }
  }

  // ============================================================
  // DATASETS
  // ============================================================
  async uploadDataset(file: File): Promise<BackendDataset> {
    const formData = new FormData();
    formData.append("file", file);
    const res = await fetch(`${this.baseUrl}/api/datasets/upload`, {
      method: "POST",
      headers: this.authHeaders(false),
      body: formData,
    });
    if (!res.ok) throw new Error(await res.text());
    return res.json();
  }

  async listDatasets(): Promise<BackendDataset[]> {
    return this.get<BackendDataset[]>("/api/datasets/", true);
  }

  async getDataset(id: number): Promise<BackendDataset> {
    return this.get<BackendDataset>(`/api/datasets/${id}`, true);
  }

  async previewDataset(id: number, nRows: number = 10) {
    return this.get<{
      columns: string[];
      sample_rows: Record<string, unknown>[];
      n_total_rows: number;
    }>(`/api/datasets/${id}/preview?n_rows=${nRows}`, true);
  }

  async deleteDataset(id: number): Promise<void> {
    const res = await fetch(`${this.baseUrl}/api/datasets/${id}`, {
      method: "DELETE",
      headers: this.authHeaders(),
    });
    if (!res.ok) throw new Error(await res.text());
  }

  // ============================================================
  // EXPERIMENTS
  // ============================================================
  async runExperiment(
    datasetId: number,
    options: { target_column?: string; objective?: string; name?: string } = {}
  ): Promise<BackendExperiment> {
    return this.post<BackendExperiment>("/api/experiments/run", {
      dataset_id: datasetId,
      ...options,
    });
  }

  async getExperiment(id: number): Promise<BackendExperiment> {
    return this.get<BackendExperiment>(`/api/experiments/${id}`, true);
  }

  async getMethodMonitor(id: number) {
    return this.get<{
      experiment_id: number;
      n_steps: number;
      steps: Array<{
        step: string;
        step_order: number;
        selected_method: string;
        why_chosen: string;
        why_not_alternatives: Array<{ alternative: string; reason_rejected: string }>;
        benefits: string[];
        limitations: string[];
        goal_alignment: string;
        duration_ms: number;
      }>;
    }>(`/api/experiments/${id}/method-monitor`, true);
  }

  async getInsights(experimentId: number) {
    return this.get<
      Array<{
        id: number;
        type: string;
        severity: string;
        title: string;
        nexa_format: Record<string, string>;
      }>
    >(`/api/experiments/${experimentId}/insights`, true);
  }

  async listExperiments(): Promise<BackendExperiment[]> {
    return this.get<BackendExperiment[]>("/api/experiments/", true);
  }

  // ============================================================
  // REALTIME WEBSOCKET
  // ============================================================
  openRealtimeStream(
    onMessage: (data: any) => void,
    onError?: (e: Event) => void
  ): WebSocket {
    const wsUrl =
      this.baseUrl.replace(/^http/, "ws") + "/api/realtime/ws";
    const ws = new WebSocket(wsUrl);
    ws.onmessage = (e) => {
      try {
        onMessage(JSON.parse(e.data));
      } catch {
        onMessage(e.data);
      }
    };
    if (onError) ws.onerror = onError;
    return ws;
  }

  // ============================================================
  // INTERNAL HELPERS
  // ============================================================
  private async get<T>(path: string, requireAuth = false): Promise<T> {
    const res = await fetch(`${this.baseUrl}${path}`, {
      headers: this.authHeaders(requireAuth),
    });
    if (!res.ok) throw new Error(await res.text());
    return res.json();
  }

  private async post<T>(path: string, body: unknown): Promise<T> {
    const res = await fetch(`${this.baseUrl}${path}`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...this.authHeaders(),
      },
      body: JSON.stringify(body),
    });
    if (!res.ok) throw new Error(await res.text());
    return res.json();
  }

  private authHeaders(includeContentType = true): Record<string, string> {
    const headers: Record<string, string> = {};
    const token = this.getToken();
    if (token) headers.Authorization = `Bearer ${token}`;
    if (includeContentType) headers["Content-Type"] = "application/json";
    return headers;
  }

  private saveToken(token: string) {
    if (typeof localStorage !== "undefined") {
      localStorage.setItem(TOKEN_STORAGE_KEY, token);
    }
  }

  private getToken(): string | null {
    if (typeof localStorage === "undefined") return null;
    return localStorage.getItem(TOKEN_STORAGE_KEY);
  }
}
