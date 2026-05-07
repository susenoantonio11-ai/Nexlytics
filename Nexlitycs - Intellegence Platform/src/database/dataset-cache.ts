/**
 * Dataset Cache - persists profile + last result per dataset locally.
 * Avoids re-running profiler when user navigates between pages.
 */
import { LocalStore } from "./local-storage";
import type { DataProfile, PipelineResult } from "../types";

interface CacheEntry {
  datasetId: number | string;
  filename?: string;
  profile?: DataProfile;
  lastResult?: PipelineResult;
  timestamp: string;
}

export class DatasetCache {
  private static KEY = "dataset_cache_v1";

  static save(entry: CacheEntry) {
    const all = this.loadAll();
    const idx = all.findIndex((e) => e.datasetId === entry.datasetId);
    if (idx >= 0) all[idx] = entry;
    else all.push(entry);
    LocalStore.set(this.KEY, all);
  }

  static get(datasetId: number | string): CacheEntry | null {
    const all = this.loadAll();
    return all.find((e) => e.datasetId === datasetId) || null;
  }

  static loadAll(): CacheEntry[] {
    return LocalStore.get<CacheEntry[]>(this.KEY, []) || [];
  }

  static remove(datasetId: number | string) {
    const all = this.loadAll().filter((e) => e.datasetId !== datasetId);
    LocalStore.set(this.KEY, all);
  }

  static clear() {
    LocalStore.remove(this.KEY);
  }
}
