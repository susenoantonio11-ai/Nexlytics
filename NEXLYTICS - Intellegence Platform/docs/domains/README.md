# Nexlytics Domain Modules

Tiga sub-domain spesialisasi yang dapat diaktifkan tergantung jenis dataset user.

| Domain | Triggers | Dokumentasi |
|--------|----------|-------------|
| **Geospatial** | Dataset memiliki kolom `lat`, `lon`, atau alamat geografis | [GEOSPATIAL.md](./GEOSPATIAL.md) |
| **NLP** | Dataset memiliki kolom text bebas (review, comment, description) | [NLP.md](./NLP.md) |
| **Health** | Dataset medical (vital signs, lab values, patient outcomes) | [HEALTH.md](./HEALTH.md) |

## Struktur Folder

```
ml_engine/domains/                          src/visualizations/
├── geospatial/  (6 backend modules)        ├── geospatial/  (5 components)
├── nlp/         (7 backend modules)        ├── nlp/         (6 components)
└── health/      (6 backend modules)        └── health/      (6 components)
```

Sample data per domain ada di `sample_data/{geospatial,nlp,health}/`.

## Auto-Detection (Future)

Roadmap: Nexlytics dapat auto-detect domain saat dataset diupload:

- **Geospatial**: jika ada kolom `lat`/`lon` valid, atau nama yang match `latitude/longitude/coordinates`
- **NLP**: jika ada kolom dengan rata-rata text length > 50 chars dan banyak unique values
- **Health**: jika nama kolom match medical vocabulary (BP, HR, glucose, BMI, etc.)
- **Default**: tabular regression/classification via AccuracyPipeline

Setelah domain terdeteksi, UI dapat menampilkan visualisasi dan analisis spesifik domain.

## CRISP-DM Compliance

Setiap domain mengikuti CRISP-DM lengkap:
1. **Business Understanding**: domain-specific goals (route optimization, sentiment monitoring, patient outcomes)
2. **Data Understanding**: domain-specific validation (coordinate range, text language, clinical normal ranges)
3. **Data Preparation**: domain-specific preprocessing (projection, tokenization, medical imputation)
4. **Modeling**: domain-appropriate algorithms (DBSCAN, TF-IDF+LogReg, calibrated RF)
5. **Evaluation**: domain-specific metrics (cluster validity, F1+confusion matrix, calibration+sensitivity/PPV)
6. **Deployment**: realtime monitoring, alerts, decision recommendations

## Method Monitor

Setiap method backend mengembalikan `method_monitor` dict berisi:
- `selected_method` + `why_chosen`
- `why_not_alternatives`: list of {alternative, reason_rejected}
- `limitations`: known constraints

Output ini di-render di UI untuk Explainable AI compliance.
