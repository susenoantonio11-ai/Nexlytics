# Cara Integrasi AI Engine ke Upload Dataset Page

Panduan langkah demi langkah untuk wire up `upload-dataset.html` dengan client-side AI Engine + Python backend.

## Arsitektur Integrasi

```
upload-dataset.html (UI)
       ↓ user drops file
   UploadService.parseFile()        ← TypeScript, runs in browser
       ↓ Dataset object (rows[])
   NexlyticsPipeline.run()          ← Instant client-side preview
       ↓ profile + suggested target + draft Nexa
   Render preview card immediately ← user sees result in <1s
       ↓ user clicks "Confirm & Train"
   NexlyticsApiClient.uploadDataset(file)  ← Send raw file
   NexlyticsApiClient.runExperiment(id)    ← Background ML training
       ↓ poll status
   NexlyticsApiClient.getMethodMonitor(id) ← Full XAI trace
       ↓
   Render Method Monitor UI         ← User sees full reasoning
```

## Step 1: Tambahkan Script Tag di upload-dataset.html

Build TypeScript ke single bundle file (`/static/nexlytics.bundle.js`) dengan tool seperti `esbuild` atau `tsc + rollup`. Atau gunakan import map untuk modul native.

```html
<!-- pendekatan ESM native (modern browsers) -->
<script type="module" src="/src/index.ts"></script>

<!-- ATAU pendekatan bundled (lebih kompatibel) -->
<script src="/dist/nexlytics.bundle.js"></script>
```

Untuk MVP, paling praktis kompilasi sekali dengan:
```bash
cd src
npx tsc --outDir ../dist --module ES2020 --target ES2020
```

Lalu tambahkan importmap ke HTML:

```html
<script type="importmap">
{
  "imports": {
    "nexlytics/": "/dist/"
  }
}
</script>
```

## Step 2: Inisialisasi di Bottom of upload-dataset.html

```html
<script type="module">
  import { UploadService } from "/dist/services/upload-service.js";
  import { NexlyticsPipeline } from "/dist/ai-engine/pipeline.js";
  import { NexlyticsApiClient } from "/dist/services/api-client.js";

  const uploader = new UploadService();
  const pipeline = new NexlyticsPipeline();
  const api = new NexlyticsApiClient(window.location.origin);

  // Existing dropzone
  const dropzone = document.querySelector(".dropzone");
  const fileInput = document.querySelector("input[type=file]");

  async function handleFile(file) {
    try {
      // CLIENT-SIDE PREVIEW (instant)
      showSpinner("Profiling locally...");
      const dataset = await uploader.parseFile(file);
      const preview = pipeline.run(dataset, { goal: "Quick preview" });

      renderPreviewCard({
        rows: preview.profile.nRows,
        cols: preview.profile.nColumns,
        target: preview.targetDetection.suggestedTarget,
        targetConfidence: preview.targetDetection.confidence,
        firstNexa: preview.nexaInsight,
      });

      // PRODUCTION TRAINING (server-side)
      showButton("Confirm & Train Real Model", async () => {
        showSpinner("Uploading to backend...");
        const ds = await api.uploadDataset(file);

        showSpinner("Training real ML model...");
        const exp = await api.runExperiment(ds.id, { objective: "auto" });
        await waitForCompletion(api, exp.id);

        // Get Method Monitor + Insights
        const monitor = await api.getMethodMonitor(exp.id);
        const insights = await api.getInsights(exp.id);

        // Navigate to Method Monitor page
        window.location.href = `/method-monitor.html?exp=${exp.id}`;
      });
    } catch (err) {
      showError(err.message);
    }
  }

  async function waitForCompletion(api, expId, maxWait = 60000) {
    const start = Date.now();
    while (Date.now() - start < maxWait) {
      const exp = await api.getExperiment(expId);
      if (exp.status === "completed") return exp;
      if (exp.status === "failed") throw new Error("Experiment failed");
      await new Promise((r) => setTimeout(r, 1000));
    }
    throw new Error("Timeout waiting for experiment");
  }

  // Wire up
  fileInput.addEventListener("change", (e) => {
    if (e.target.files[0]) handleFile(e.target.files[0]);
  });

  dropzone.addEventListener("dragover", (e) => e.preventDefault());
  dropzone.addEventListener("drop", (e) => {
    e.preventDefault();
    if (e.dataTransfer.files[0]) handleFile(e.dataTransfer.files[0]);
  });
</script>
```

## Step 3: Render Preview Card

Tambahkan section di upload-dataset.html:

```html
<div id="preview-card" class="preview-card hidden">
  <h3>Dataset Preview <span class="badge">Local AI Engine</span></h3>
  <div class="preview-stats">
    <div class="stat"><label>Rows</label><span id="pv-rows">—</span></div>
    <div class="stat"><label>Columns</label><span id="pv-cols">—</span></div>
    <div class="stat"><label>Suggested Target (Y)</label><span id="pv-target">—</span></div>
    <div class="stat"><label>Confidence</label><span id="pv-conf">—</span></div>
  </div>

  <div class="nexa-preview">
    <h4>Initial Insight (preview only)</h4>
    <p id="pv-nexa-insight">—</p>
  </div>

  <button id="pv-confirm" class="btn btn-primary">Confirm & Train Real Model</button>
</div>
```

## Step 4: Wire ke Existing Dashboard

Setelah experiment completed, pengguna bisa langsung lihat hasil di dashboard:

```javascript
// di dashboard.html, tambah polling experiments terbaru
async function loadLatestInsights() {
  const exps = await api.listExperiments();
  const completed = exps.filter(e => e.status === "completed").slice(0, 5);
  for (const exp of completed) {
    const insights = await api.getInsights(exp.id);
    if (insights[0]) renderInsightCard(insights[0]);
  }
}
```

## Why Client-Side Preview?

1. **Instant feedback** (<500ms): User tidak perlu menunggu upload + processing untuk lihat struktur dataset
2. **Offline capability**: Profiling jalan di browser tanpa internet
3. **Confidence in preview**: Hasil match dengan output backend (sama-sama rule-based detection)
4. **Smaller bandwidth**: Backend hanya dipanggil untuk training real model
5. **Better UX**: User bisa cek dulu apakah deteksi target sudah benar sebelum commit ke training

## When to Use Backend vs Client?

| Task | Where |
|------|-------|
| Profile dataset (untuk preview) | Client (TypeScript) |
| Auto-detect target variable | Both (client = preview, backend = persist) |
| Show stats/charts of upload | Client |
| Real ML model training | **Backend (Python sklearn)** |
| Persistent storage | **Backend (PostgreSQL)** |
| Method Monitor data | **Backend (database)** |
| WebSocket realtime | **Backend** |

Rule of thumb: client-side untuk preview & instant UX, backend untuk persistence & real ML.

## Testing Integration

```bash
# Terminal 1: backend
cd backend && uvicorn app.main:app --reload

# Terminal 2: serve frontend
cd .. && python3 -m http.server 8080

# Browser
open http://localhost:8080/upload-dataset.html
# Upload sample_data/ecommerce_transactions.csv
```
