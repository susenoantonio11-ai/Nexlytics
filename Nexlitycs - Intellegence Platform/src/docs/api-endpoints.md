# Nexlytics API Endpoints

Backend FastAPI service running at `http://localhost:8000` (default).
All endpoints (except auth) require `Authorization: Bearer <jwt_token>` header.

## Auth

| Method | Path | Body | Returns |
|--------|------|------|---------|
| POST | `/api/auth/register` | `{email, password, full_name?}` | `{access_token, user}` |
| POST | `/api/auth/login` | `{email, password}` | `{access_token, user}` |
| GET | `/api/auth/me` | - | `{id, email, tier, ...}` |

## Datasets (CRISP-DM Step 2: Data Understanding)

| Method | Path | Body / Params | Returns |
|--------|------|---------------|---------|
| POST | `/api/datasets/upload` | `multipart/form-data: file` | `BackendDataset` (auto-profiled) |
| GET | `/api/datasets/` | - | `BackendDataset[]` |
| GET | `/api/datasets/{id}` | - | `BackendDataset` with columns |
| GET | `/api/datasets/{id}/preview?n_rows=10` | - | `{columns, sample_rows, n_total_rows}` |
| DELETE | `/api/datasets/{id}` | - | 204 |

The upload endpoint automatically:
1. Saves the file to storage
2. Profiles the data (column types, missing values, statistics)
3. Auto-suggests target variable with confidence score
4. Returns full metadata in one call

## Experiments (CRISP-DM Steps 4-5: Modeling + Evaluation)

| Method | Path | Body | Returns |
|--------|------|------|---------|
| POST | `/api/experiments/run` | `{dataset_id, target_column?, objective?, name?}` | `BackendExperiment` (background task) |
| GET | `/api/experiments/` | - | `BackendExperiment[]` |
| GET | `/api/experiments/{id}` | - | `BackendExperiment` (poll for status) |
| GET | `/api/experiments/{id}/method-monitor` | - | Full XAI trace with reasoning |
| GET | `/api/experiments/{id}/insights` | - | Nexa structured insights |

**Experiment status flow:**
`pending` → `running` → `completed` (or `failed`)

Poll the detail endpoint to wait for completion. Typical run time: 1-10 seconds for datasets <10K rows.

## Method Monitor (Critical XAI Feature)

`GET /api/experiments/{id}/method-monitor` returns:

```json
{
  "experiment_id": 1,
  "n_steps": 5,
  "steps": [
    {
      "step": "profiling",
      "step_order": 1,
      "selected_method": "DataProfiler",
      "why_chosen": "Profiling is always the first step...",
      "why_not_alternatives": [],
      "benefits": ["Detects column types", "..."],
      "limitations": ["Heuristic rules may misclassify edge cases"],
      "goal_alignment": "...",
      "duration_ms": 124
    },
    ...
  ]
}
```

This is the differentiator: every AI decision is traceable.

## Realtime WebSocket

`ws://localhost:8000/api/realtime/ws`

Server pushes updates every 3 seconds:

```json
{
  "type": "kpi_update",
  "tick": 5,
  "data": {
    "revenue": 81234567.89,
    "expense": 45123456.78,
    "transactions": 234,
    "active_users": 987
  }
}
```

Every 5th tick triggers a simulated AI insight:

```json
{
  "type": "ai_insight",
  "insight": {
    "type": "alert",
    "severity": "warning",
    "title": "Revenue Drop Detected",
    "message": "Revenue in Region Jakarta dropped 12% in the last hour.",
    "confidence": 0.78
  }
}
```

## TypeScript Client Usage

```typescript
import { NexlyticsApiClient } from "./services/api-client";

const api = new NexlyticsApiClient("http://localhost:8000");

// Auth
const auth = await api.register("you@email.com", "secure123", "Your Name");
// or
const auth = await api.login("you@email.com", "secure123");

// Upload + profile
const ds = await api.uploadDataset(fileFromInput);
console.log("Suggested target:", ds.suggested_target);

// Run experiment
const exp = await api.runExperiment(ds.id, { objective: "auto" });

// Poll for completion
let result = await api.getExperiment(exp.id);
while (result.status === "running" || result.status === "pending") {
  await new Promise((r) => setTimeout(r, 1000));
  result = await api.getExperiment(exp.id);
}

// Get explanation
const monitor = await api.getMethodMonitor(exp.id);
const insights = await api.getInsights(exp.id);

// Realtime
const ws = api.openRealtimeStream((data) => console.log("Live:", data));
```
