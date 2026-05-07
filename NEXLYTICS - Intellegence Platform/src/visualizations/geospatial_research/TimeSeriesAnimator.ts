/**
 * TimeSeriesAnimator - flood evolution animation control untuk Leaflet.
 *
 * Features:
 * - Time slider untuk scrub through frames
 * - Play/Pause/Stop controls
 * - Auto-loop opsional
 * - Per-frame statistics overlay (flooded %, area km²)
 * - Evolution curve mini-chart
 * - Phase indicator (rising/peak/receding)
 */
import { NEXLYTICS_THEME, escapeXml } from "../_shared";

declare const L: any;

export interface TimeSeriesFrame {
  id: number;
  timestamp: string;
  label: string;
  flooded_percentage: number;
  area_km2: number;
  wms_url?: string;
  png_url?: string;
  bounds: [number, number, number, number]; // [minX, minY, maxX, maxY]
}

export interface TimeSeriesAnimationData {
  type: string;
  n_frames: number;
  duration_ms_per_frame?: number;
  auto_play?: boolean;
  loop?: boolean;
  frames: TimeSeriesFrame[];
  evolution_curve: { timestamp: string; flooded_percentage: number; area_km2: number }[];
  peak_flood?: { timestamp: string; flooded_percentage: number; area_km2: number };
  phases?: { from: string; to: string; phase: string; delta_percentage: number }[];
}

export interface TimeSeriesAnimatorOptions {
  containerId: string;             // map container
  controlContainerId?: string;     // optional: separate container untuk controls
  durationMsPerFrame?: number;
  autoPlay?: boolean;
  loop?: boolean;
}

export class TimeSeriesAnimator {
  private map: any;
  private currentFrameIdx: number = 0;
  private playing: boolean = false;
  private intervalHandle: any = null;
  private currentLayer: any = null;
  private data: TimeSeriesAnimationData | null = null;
  private controlsContainer: HTMLElement | null = null;

  constructor(private options: TimeSeriesAnimatorOptions, mapInstance: any) {
    this.map = mapInstance;
  }

  /**
   * Load animation data + render controls.
   */
  load(data: TimeSeriesAnimationData): { success: boolean; error?: string } {
    if (typeof L === "undefined") {
      return { success: false, error: "Leaflet not loaded" };
    }
    this.data = data;
    this.currentFrameIdx = 0;

    // Render controls
    const controlId = this.options.controlContainerId || `${this.options.containerId}-timeseries`;
    let container = document.getElementById(controlId);
    if (!container) {
      container = document.createElement("div");
      container.id = controlId;
      const parent = document.getElementById(this.options.containerId);
      if (parent) parent.appendChild(container);
    }
    this.controlsContainer = container;
    this.renderControls();

    // Show first frame
    this.showFrame(0);

    if (this.options.autoPlay ?? data.auto_play) {
      this.play();
    }
    return { success: true };
  }

  play() {
    if (!this.data || this.playing) return;
    this.playing = true;
    const dur = this.options.durationMsPerFrame ?? this.data.duration_ms_per_frame ?? 800;
    this.intervalHandle = setInterval(() => {
      this.next();
    }, dur);
    this.updateButtonStates();
  }

  pause() {
    this.playing = false;
    if (this.intervalHandle) {
      clearInterval(this.intervalHandle);
      this.intervalHandle = null;
    }
    this.updateButtonStates();
  }

  stop() {
    this.pause();
    this.showFrame(0);
  }

  next() {
    if (!this.data) return;
    let idx = this.currentFrameIdx + 1;
    if (idx >= this.data.n_frames) {
      if (this.options.loop ?? this.data.loop) {
        idx = 0;
      } else {
        this.pause();
        return;
      }
    }
    this.showFrame(idx);
  }

  prev() {
    if (!this.data) return;
    let idx = this.currentFrameIdx - 1;
    if (idx < 0) idx = this.data.n_frames - 1;
    this.showFrame(idx);
  }

  showFrame(idx: number) {
    if (!this.data) return;
    const frame = this.data.frames[idx];
    if (!frame) return;
    this.currentFrameIdx = idx;

    // Remove previous layer
    if (this.currentLayer && this.map) {
      this.map.removeLayer(this.currentLayer);
      this.currentLayer = null;
    }

    // Add new layer (WMS atau image overlay)
    if (frame.wms_url) {
      // Parse WMS URL into base + layer params
      this.currentLayer = L.tileLayer(frame.wms_url, {
        opacity: 0.7,
        attribution: "Nexlytics flood evolution",
      }).addTo(this.map);
    } else if (frame.png_url) {
      const bounds = [
        [frame.bounds[1], frame.bounds[0]] as [number, number],
        [frame.bounds[3], frame.bounds[2]] as [number, number],
      ] as [[number, number], [number, number]];
      this.currentLayer = L.imageOverlay(frame.png_url, bounds, {
        opacity: 0.7,
      }).addTo(this.map);
    }

    // Update controls UI
    this.updateUI();
  }

  /**
   * Render controls HTML.
   */
  private renderControls() {
    if (!this.controlsContainer || !this.data) return;
    const t = NEXLYTICS_THEME;
    this.controlsContainer.style.cssText = `
      position: absolute;
      bottom: 24px;
      right: 24px;
      z-index: 1000;
      background: ${t.bgSurface};
      border: 1px solid ${t.border};
      border-radius: 12px;
      padding: 16px 18px;
      min-width: 360px;
      max-width: 480px;
      font-family: 'Inter', sans-serif;
      box-shadow: 0 8px 30px rgba(0,0,0,0.6);
    `;

    const peak = this.data.peak_flood;

    this.controlsContainer.innerHTML = `
      <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px;">
        <div>
          <div style="
            font-size: 9px;
            color: ${t.textMuted};
            font-weight: 800;
            letter-spacing: 2px;
          ">FLOOD EVOLUTION</div>
          <div id="ts-current-label" style="
            font-size: 14px;
            color: ${t.text};
            font-weight: 700;
            margin-top: 4px;
          ">—</div>
        </div>
        <div style="text-align: right;">
          <div style="
            font-size: 9px;
            color: ${t.textMuted};
            font-weight: 800;
            letter-spacing: 1.5px;
          ">FRAME</div>
          <div id="ts-frame-counter" style="
            font-size: 14px;
            color: ${t.accent};
            font-weight: 800;
            font-family: 'JetBrains Mono', monospace;
          ">—</div>
        </div>
      </div>

      <!-- Stats per frame -->
      <div style="display: flex; gap: 14px; margin-bottom: 12px;">
        <div style="flex: 1;">
          <div style="font-size: 8px; color: ${t.textMuted}; font-weight: 700; letter-spacing: 1px;">FLOODED %</div>
          <div id="ts-pct" style="font-size: 22px; color: ${t.danger}; font-weight: 800;">—</div>
        </div>
        <div style="flex: 1;">
          <div style="font-size: 8px; color: ${t.textMuted}; font-weight: 700; letter-spacing: 1px;">AREA km²</div>
          <div id="ts-area" style="font-size: 22px; color: ${t.warning}; font-weight: 800;">—</div>
        </div>
        <div style="flex: 1;">
          <div style="font-size: 8px; color: ${t.textMuted}; font-weight: 700; letter-spacing: 1px;">PHASE</div>
          <div id="ts-phase" style="font-size: 11px; font-weight: 800; letter-spacing: 1.5px; padding: 4px 8px; background: ${t.bgElevated}; border-radius: 4px; display: inline-block; margin-top: 4px;">—</div>
        </div>
      </div>

      <!-- Mini evolution chart -->
      <div id="ts-chart" style="height: 60px; margin-bottom: 12px; background: ${t.bgElevated}; border-radius: 6px; padding: 6px;"></div>

      <!-- Slider -->
      <input type="range" id="ts-slider" min="0" max="${this.data.n_frames - 1}" value="0" step="1"
             style="width: 100%; margin-bottom: 10px; accent-color: ${t.primary};" />

      <!-- Buttons -->
      <div style="display: flex; gap: 6px;">
        <button id="ts-stop" style="${this._btnCss(t)}">⏹ Stop</button>
        <button id="ts-prev" style="${this._btnCss(t)}">◀ Prev</button>
        <button id="ts-play" style="${this._btnCss(t, true)}">▶ Play</button>
        <button id="ts-next" style="${this._btnCss(t)}">Next ▶</button>
      </div>

      ${peak ? `<div style="margin-top: 12px; padding: 8px 10px; background: rgba(214, 28, 255, 0.1); border-left: 3px solid ${t.primary}; border-radius: 4px; font-size: 10px; color: ${t.text};">
        <strong style="color: ${t.primary};">PEAK FLOOD:</strong> ${escapeXml(peak.timestamp)} — ${peak.flooded_percentage.toFixed(1)}% (${peak.area_km2.toFixed(2)} km²)
      </div>` : ""}
    `;

    // Wire up event handlers
    this.wireControls();
    this.renderMiniChart();
  }

  private _btnCss(t: typeof NEXLYTICS_THEME, primary: boolean = false): string {
    return `
      flex: 1;
      padding: 8px 10px;
      background: ${primary ? t.primary : "transparent"};
      color: ${primary ? t.bg : t.text};
      border: 1px solid ${primary ? t.primary : t.border};
      border-radius: 6px;
      font-size: 11px;
      font-weight: 700;
      letter-spacing: 1px;
      cursor: pointer;
      font-family: 'Inter', sans-serif;
      text-transform: uppercase;
    `;
  }

  private wireControls() {
    const slider = document.getElementById("ts-slider") as HTMLInputElement | null;
    const playBtn = document.getElementById("ts-play");
    const pauseBtn = document.getElementById("ts-stop");
    const prevBtn = document.getElementById("ts-prev");
    const nextBtn = document.getElementById("ts-next");

    slider?.addEventListener("input", (e) => {
      this.pause();
      this.showFrame(parseInt((e.target as HTMLInputElement).value));
    });

    playBtn?.addEventListener("click", () => {
      if (this.playing) this.pause();
      else this.play();
    });
    pauseBtn?.addEventListener("click", () => this.stop());
    prevBtn?.addEventListener("click", () => { this.pause(); this.prev(); });
    nextBtn?.addEventListener("click", () => { this.pause(); this.next(); });
  }

  private renderMiniChart() {
    if (!this.data) return;
    const chart = document.getElementById("ts-chart");
    if (!chart) return;

    const w = chart.clientWidth || 360;
    const h = 50;
    const padding = 4;
    const curve = this.data.evolution_curve;
    if (curve.length === 0) return;

    const maxPct = Math.max(...curve.map((c) => c.flooded_percentage), 1);
    const stepX = (w - 2 * padding) / Math.max(1, curve.length - 1);

    const points = curve
      .map((c, i) => {
        const x = padding + i * stepX;
        const y = h - padding - (c.flooded_percentage / maxPct) * (h - 2 * padding);
        return `${x},${y}`;
      })
      .join(" ");

    chart.innerHTML = `
      <svg width="100%" height="${h}" viewBox="0 0 ${w} ${h}" xmlns="http://www.w3.org/2000/svg">
        <polyline points="${points}" fill="none" stroke="${NEXLYTICS_THEME.primary}" stroke-width="2" />
        <circle id="ts-chart-marker" cx="${padding}" cy="${h - padding}" r="4" fill="${NEXLYTICS_THEME.accent}" />
      </svg>
    `;
  }

  private updateUI() {
    if (!this.data) return;
    const frame = this.data.frames[this.currentFrameIdx];
    if (!frame) return;

    const labelEl = document.getElementById("ts-current-label");
    if (labelEl) labelEl.textContent = frame.label;

    const counterEl = document.getElementById("ts-frame-counter");
    if (counterEl) counterEl.textContent = `${this.currentFrameIdx + 1}/${this.data.n_frames}`;

    const pctEl = document.getElementById("ts-pct");
    if (pctEl) pctEl.textContent = `${frame.flooded_percentage.toFixed(1)}%`;

    const areaEl = document.getElementById("ts-area");
    if (areaEl) areaEl.textContent = frame.area_km2.toFixed(2);

    const phaseEl = document.getElementById("ts-phase");
    if (phaseEl) {
      const phase = this._currentPhase();
      phaseEl.textContent = phase.label;
      phaseEl.style.color = phase.color;
    }

    const slider = document.getElementById("ts-slider") as HTMLInputElement | null;
    if (slider) slider.value = String(this.currentFrameIdx);

    // Update chart marker
    const marker = document.getElementById("ts-chart-marker") as any;
    if (marker && this.data.frames.length > 1) {
      const chart = document.getElementById("ts-chart");
      const w = chart?.clientWidth || 360;
      const padding = 4;
      const stepX = (w - 2 * padding) / (this.data.frames.length - 1);
      const x = padding + this.currentFrameIdx * stepX;
      marker.setAttribute("cx", String(x));
    }
  }

  private updateButtonStates() {
    const playBtn = document.getElementById("ts-play");
    if (!playBtn) return;
    playBtn.textContent = this.playing ? "⏸ Pause" : "▶ Play";
  }

  private _currentPhase(): { label: string; color: string } {
    if (!this.data?.phases || this.currentFrameIdx === 0) {
      return { label: "INITIAL", color: NEXLYTICS_THEME.textMuted };
    }
    const idx = this.currentFrameIdx - 1;
    const phase = this.data.phases[idx];
    if (!phase) return { label: "—", color: NEXLYTICS_THEME.textMuted };
    if (phase.phase === "rising") return { label: "↑ RISING", color: NEXLYTICS_THEME.danger };
    if (phase.phase === "receding") return { label: "↓ RECEDING", color: NEXLYTICS_THEME.success };
    return { label: "═ STABLE", color: NEXLYTICS_THEME.warning };
  }

  destroy() {
    this.pause();
    if (this.currentLayer && this.map) {
      this.map.removeLayer(this.currentLayer);
    }
    if (this.controlsContainer) {
      this.controlsContainer.remove();
    }
  }
}
