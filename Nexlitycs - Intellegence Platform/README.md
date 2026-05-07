# NEXLYTICS

> **Realtime Intelligence Engine for Business, Market, and AI**
> *See Everything. Decide Faster.*

Nexlytics adalah platform analitik cerdas yang menggabungkan Realtime Analytics, Data Science, Machine Learning, Business Intelligence, dan Explainable AI dalam satu workspace terintegrasi. Dirancang mengikuti metodologi **CRISP-DM** secara strict, dengan fitur unggulan **Method Monitor** untuk transparansi penuh setiap keputusan AI.

---

## Arsitektur

Nexlytics dirancang sebagai monorepo dengan tiga komponen utama yang dapat dideploy bersama atau terpisah.

```
nexlytics/
├── backend/              # FastAPI REST API + WebSocket
│   ├── app/
│   │   ├── api/          # Endpoint routers (auth, datasets, experiments, realtime)
│   │   ├── core/         # Config & security (JWT, password hashing)
│   │   ├── database/     # SQLAlchemy models & session
│   │   ├── schemas/      # Pydantic request/response models
│   │   └── main.py       # FastAPI app entry point
│   └── requirements.txt
│
├── ml_engine/            # Independent Python ML library
│   ├── profilers/        # DataProfiler (CRISP-DM Step 2)
│   ├── detectors/        # TargetDetector (auto Y identification)
│   ├── selectors/        # ModelSelector (rule-based AutoML)
│   ├── runners/          # Real ML model runners (regression, classification, anomaly, forecasting)
│   ├── monitors/         # MethodMonitor (Explainable AI core)
│   └── pipeline.py       # End-to-end orchestrator
│
├── frontend/             # Future: app pages (Method Monitor UI, Goal Setup)
│   └── app/
│
├── sample_data/          # E-commerce transactions for testing
│   ├── ecommerce_transactions.csv  (1500 rows)
│   └── example_nexa_output.json
│
├── storage/              # Uploaded dataset files (gitignored in production)
│
├── docs/                 # Architecture documents
│
├── index.html            # Landing page (existing static)
├── dashboard.html        # Primary Monitor (existing static)
├── upload-dataset.html   # Upload UI (existing static)
├── create-account.html   # Auth pages (existing static)
├── get-started.html
├── continue-with-google.html
├── verify-email.html
├── processing.html
└── nexlytics_logo.svg    # Brand logo
```

---

## Quick Start

### Prasyarat
- Python 3.10+
- pip
- (Opsional) PostgreSQL untuk produksi
- (Opsional) Docker

### 1. Install Dependencies

```bash
cd backend
pip install -r requirements.txt
```

### 2. Konfigurasi (Opsional)

Buat file `.env` di root proyek:

```bash
DATABASE_URL=sqlite:///./nexlytics.db   # atau postgresql://user:pass@host:5432/nexlytics
SECRET_KEY=$(python -c "import secrets; print(secrets.token_hex(32))")
DEBUG=True
```

Default sudah aman untuk development (SQLite + dev secret).

### 3. Jalankan Backend

```bash
cd backend
uvicorn app.main:app --reload --port 8000
```

Akses:
- API docs interaktif: http://localhost:8000/docs
- ReDoc: http://localhost:8000/redoc
- Frontend statis: http://localhost:8000/static/index.html

### 4. Coba End-to-End Flow

```bash
# Register user
curl -X POST http://localhost:8000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"you@example.com","password":"securepass123","full_name":"You"}'

# Login (gunakan token dari response)
TOKEN="<paste_access_token>"

# Upload sample dataset
curl -X POST http://localhost:8000/api/datasets/upload \
  -H "Authorization: Bearer $TOKEN" \
  -F "file=@sample_data/ecommerce_transactions.csv"

# Run experiment
curl -X POST http://localhost:8000/api/experiments/run \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"dataset_id":1,"objective":"auto"}'

# Check Method Monitor
curl http://localhost:8000/api/experiments/1/method-monitor \
  -H "Authorization: Bearer $TOKEN"
```

---

## API Reference

### Authentication
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/auth/register` | Daftarkan user baru, return JWT |
| POST | `/api/auth/login` | Login, return JWT |
| GET | `/api/auth/me` | Get current user info |

### Datasets
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/datasets/upload` | Upload CSV/Excel/JSON, auto-profile + suggest target |
| GET | `/api/datasets/` | List user datasets |
| GET | `/api/datasets/{id}` | Get dataset detail dengan column metadata |
| GET | `/api/datasets/{id}/preview?n_rows=10` | Preview rows |
| DELETE | `/api/datasets/{id}` | Hapus dataset |

### Experiments (ML Pipeline)
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/experiments/run` | Jalankan ML pipeline (background task) |
| GET | `/api/experiments/` | List experiments user |
| GET | `/api/experiments/{id}` | Get status & metrics |
| GET | `/api/experiments/{id}/method-monitor` | **Critical: full XAI trace** |
| GET | `/api/experiments/{id}/insights` | Nexa structured AI insights |

### Realtime
| Method | Endpoint | Description |
|--------|----------|-------------|
| WS | `/api/realtime/ws` | WebSocket: live KPI + AI alerts |

---

## CRISP-DM Implementation

Nexlytics mengimplementasikan keenam fase CRISP-DM secara teknis:

| Fase CRISP-DM | Komponen Nexlytics |
|---------------|---------------------|
| 1. Business Understanding | `User.business_objective`, `Goal Setup Interface` |
| 2. Data Understanding | `DataProfiler`, `TargetDetector`, `Dataset preview` |
| 3. Data Preparation | `DataPipeline`, `DataQualityReport` (Wang & Strong, 1996) |
| 4. Modeling | `ModelSelector`, `RegressionRunner`, `ClassificationRunner`, dll |
| 5. Evaluation | `MethodMonitor`, metrics tracking, alternatives logging |
| 6. Deployment | `Primary Monitor (Dashboard)`, `RealtimeStream`, `Insight delivery` |

---

## Method Monitor: The Critical Differentiator

Setiap experiment mencatat penuh setiap keputusan AI dengan format Explainable AI ([Adadi & Berrada, 2018](https://ieeexplore.ieee.org/document/8466590)):

```json
{
  "step": "model_selection",
  "selected_method": "random_forest_regressor",
  "why_chosen": "Target is continuous numerical (revenue values)...",
  "why_not_alternatives": [
    {"alternative": "linear_regression", "reason_rejected": "Lower score; relationships likely non-linear"},
    {"alternative": "arima", "reason_rejected": "Forecasting not selected; auto mode preferred regression"}
  ],
  "benefits": ["Handles non-linear relationships", "Provides feature importance"],
  "limitations": ["Less interpretable than linear", "Larger memory footprint"],
  "goal_alignment": "Choosing the right model directly impacts insight quality..."
}
```

Ini yang membedakan Nexlytics dari platform analytics lain: **setiap keputusan AI dapat ditelusuri, dijelaskan, dan diverifikasi**.

---

## Nexa AI Agent Output Format

Setiap insight mengikuti format struktural:

```
[DATA SUMMARY] Profiled 1500 rows × 11 columns...
[DETECTED TARGET VARIABLE] total_amount
[SELECTED METHOD] random_forest_regressor
[WHY THIS METHOD] Continuous numerical target with non-linear feature relationships...
[WHY NOT OTHER METHODS] Linear regression rejected because... ARIMA rejected because...
[MODEL RESULT] R² = 0.84, RMSE = 2,845,126
[INSIGHT] The model explains 84% of revenue variance. Top drivers: unit_price, quantity, product.
[RECOMMENDATION] Suitable for production forecasting. Re-train monthly.
[CONFIDENCE SCORE] 0.84
```

---

## Database Schema (Highlights)

| Table | Purpose |
|-------|---------|
| `users` | Account + tier (free, pro, enterprise) + business objective |
| `datasets` | Uploaded files + auto-profile metadata |
| `dataset_columns` | Per-column type inference + statistics |
| `data_quality_reports` | Wang & Strong dimensions (completeness, accuracy, etc) |
| `experiments` | ML run history + metrics + selection reasoning |
| `method_logs` | **Method Monitor: full XAI trace per step** |
| `insights` | Nexa structured output |
| `realtime_events` | Streaming event log |

---

## Tech Stack

- **Backend**: FastAPI (async, OpenAPI auto-docs, type-safe)
- **Database**: SQLAlchemy ORM (SQLite dev, PostgreSQL prod)
- **Auth**: JWT (python-jose) + bcrypt password hashing
- **ML**: scikit-learn, statsmodels, pandas, numpy
- **Realtime**: FastAPI native WebSocket
- **Validation**: Pydantic v2
- **Frontend**: Vanilla HTML/CSS/JS (no build step required)

---

## Roadmap

### Phase 1 ✅ (Selesai)
- Project structure monorepo
- Backend API lengkap dengan 18 endpoints
- ML Engine modular dengan 4 model runners
- Database schema dengan Method Monitor
- E2E integration test passed
- Sample dataset + example output

### Phase 2 (Berikutnya)
- Method Monitor UI (HTML page baru untuk visualisasi XAI)
- Goal Setup Interface (Business Understanding wizard)
- Wire up existing HTML pages dengan API calls
- WebSocket integration di dashboard

### Phase 3 (Lanjutan)
- Research Hub: experiment versioning + comparison
- AutoML: hyperparameter tuning
- Free vs Paid tier enforcement
- Model export (pickle, ONNX)
- Email verification flow

---

## Referensi Akademik

Arsitektur dan keputusan desain Nexlytics didukung oleh literatur ilmiah berikut:

- Adadi, A., & Berrada, M. (2018). Peeking Inside the Black-Box: A Survey on Explainable Artificial Intelligence (XAI). *IEEE Access*, 6, 52138-52160.
- Chandola, V., Banerjee, A., & Kumar, V. (2009). Anomaly Detection: A Survey. *ACM Computing Surveys*, 41(3), 1-58.
- Dietterich, T. G. (2000). Ensemble Methods in Machine Learning. *Multiple Classifier Systems*, 1-15.
- Hastie, T., Tibshirani, R., & Friedman, J. (2009). The Elements of Statistical Learning. Springer.
- Hutter, F., Kotthoff, L., & Vanschoren, J. (2019). Automated Machine Learning. Springer.
- Hyndman, R. J., & Athanasopoulos, G. (2018). Forecasting: Principles and Practice. OTexts.
- Wang, R. Y., & Strong, D. M. (1996). Beyond Accuracy: What Data Quality Means to Data Consumers. *Journal of Management Information Systems*, 12(4), 5-33.
- Wirth, R., & Hipp, J. (2000). CRISP-DM: Towards a Standard Process Model for Data Mining.

---

## Lisensi & Branding

Nexlytics  |  *See Everything. Decide Faster.*  |  v1.0.0  |  2026
