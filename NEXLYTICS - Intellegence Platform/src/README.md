# Nexlytics AI Engine (TypeScript)

Client-side AI Engine modul untuk Nexlytics platform. Dirancang bekerja side-by-side dengan Python backend - TypeScript untuk preview cepat di browser, Python untuk real ML training di server.

## Struktur Modul

```
src/
├── ai-engine/
│   ├── profiler/              Data Profiler (CRISP-DM Step 2)
│   ├── target-detector/       Auto-detect Y variable
│   ├── feature-selector/      Pilih X variables
│   ├── model-selector/        Rule-based AutoML
│   ├── anomaly-detector/      Z-score based outlier detection
│   ├── forecasting/           Linear/MA forecasting
│   ├── decision-engine/       Combine signals into decision
│   ├── explanation-agent/     Generate Nexa Insight
│   ├── pipeline.ts            End-to-end orchestrator
│   └── index.ts               Public exports
│
├── services/
│   ├── api-client.ts          Backend API wrapper (axios-style)
│   ├── upload-service.ts      File parsing (CSV, JSON)
│   └── index.ts
│
├── database/
│   ├── local-storage.ts       Typed localStorage wrapper
│   ├── dataset-cache.ts       Cache profile per dataset
│   └── index.ts
│
├── api/
│   ├── endpoints.ts           Single source of truth for API paths
│   └── index.ts
│
├── types/
│   └── index.ts               Shared type definitions
│
├── examples/
│   ├── sample_dataset.json    Input format example
│   └── sample_nexa_output.json Output format example
│
├── docs/
│   ├── api-endpoints.md       Backend API reference
│   └── upload-integration.md  How to wire up upload-dataset.html
│
├── tsconfig.json              TypeScript config
├── package.json               Module metadata
└── index.ts                   Main entry point
```

## Quick Start

```bash
cd src
npm install
npm run build  # compile to ../dist/

# Or bundle for browser
npx esbuild index.ts --bundle --format=esm --outfile=../dist/bundle.js
```

## Usage

```typescript
import {
  NexlyticsPipeline,
  UploadService,
  NexlyticsApiClient,
} from "./index";

// 1. Parse user-uploaded file
const uploader = new UploadService();
const dataset = await uploader.parseFile(fileFromInput);

// 2. Run instant client-side pipeline
const pipeline = new NexlyticsPipeline();
const result = pipeline.run(dataset, {
  goal: "Predict transaction revenue",
  enableAnomalyDetection: true,
  enableForecasting: true,
});

console.log(result.nexaInsight); // Structured insight
console.log(result.methodMonitor); // Full XAI trace

// 3. Send to backend for real ML training
const api = new NexlyticsApiClient();
const ds = await api.uploadDataset(fileFromInput);
const exp = await api.runExperiment(ds.id);
const monitor = await api.getMethodMonitor(exp.id);
```

## Verifikasi Hasil

Pipeline diuji dengan `sample_data/ecommerce_transactions.csv` (1500 rows):

| Component | Output |
|-----------|--------|
| Profile | 1500 rows × 11 columns, 5 categorical + 4 numerical + 1 datetime + 1 boolean |
| Target Detection | `total_amount` (confidence 0.60) |
| Feature Selection | 9 selected, 2 rejected (id-like, low quality) |
| Model Selection | `random_forest_regressor` (regression task) |
| Anomaly Detection | 18 anomalies (1.2%) detected via Z-score |
| Forecasting | 30-period forward forecast |
| Decision | risk: medium, confidence: 0.85 |
| Nexa Insight | Full structured output dengan 9 fields |
| Method Monitor | 8 steps tracked dengan reasoning |

## Hubungan dengan Python Backend

| Aspect | TypeScript (Browser) | Python (Backend) |
|--------|----------------------|------------------|
| Data Profiler | Heuristic type inference | Same logic + pandas dtype |
| Target Detector | Same scoring algorithm | Same scoring algorithm |
| Model Selector | Rule-based, no training | Same rules + actual sklearn training |
| ML Runner | None (preview only) | Real RandomForest, IsolationForest, ARIMA |
| Anomaly Detector | Z-score (statistical) | Isolation Forest (ML) |
| Forecaster | Linear trend / MA | ARIMA / Prophet |
| Decision Engine | Same rules | Same rules |
| Explanation Agent | Same templates | Same templates + persisted to DB |
| Method Monitor | In-memory | Persisted to PostgreSQL |

Hasil profiling, target detection, dan model selection antara TS dan Python harus konsisten. Yang berbeda: actual model training (Python only).

## Referensi Akademik

- Adadi & Berrada (2018) - Explainable AI Survey
- Chandola, Banerjee & Kumar (2009) - Anomaly Detection
- Hyndman & Athanasopoulos (2018) - Forecasting Principles
- Hutter, Kotthoff & Vanschoren (2019) - AutoML
- Wang & Strong (1996) - Data Quality Framework
- Wirth & Hipp (2000) - CRISP-DM

## Lisensi

Proprietary - Nexlytics Platform
