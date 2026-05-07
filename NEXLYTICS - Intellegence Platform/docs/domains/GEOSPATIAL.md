# GEOSPATIAL Domain - Nexlytics

Spatial data science modules untuk analisis lokasi, demografi, distribusi geografis, dan optimasi rute.

## Komponen

### Backend Python (`ml_engine/domains/geospatial/`)

| Module | Fungsi |
|--------|--------|
| `SpatialAnalyzer` | Validasi koordinat, haversine distance, density grid, dispersion stats |
| `ChoroplethBuilder` | Aggregate metric per region (sum/mean/median/count) |
| `HeatmapGenerator` | 2D density grid weighted by metric, Gaussian smoothing |
| `SpatialClusterDetector` | DBSCAN clustering dengan haversine metric |
| `RegionPerformanceAnalyzer` | Multi-KPI region ranking dengan composite score |
| `RouteAnalyzer` | Movement trajectory analysis, distance, speed |

### Frontend Visualisasi (`src/visualizations/geospatial/`)

| Component | Output |
|-----------|--------|
| `GeoMap` | Point map dengan kategori warna |
| `ChoroplethMap` | Region ranking bars dengan sequential color scale |
| `GeoHeatmap` | Density visualization dengan radial glow effect |
| `SpatialClusterMap` | DBSCAN clusters + outlier marks + centroid labels |
| `RegionPerformanceMap` | Leaderboard dengan medali + per-KPI bars |

## Sample Data

`sample_data/geospatial/outlets.csv` - 500 outlet Nexlytics di 10 kota Indonesia dengan koordinat lat/lon, monthly_revenue, n_customers, channel.

## CRISP-DM Mapping

- **Data Understanding**: `SpatialAnalyzer.validate_coordinates()` - cek out-of-range, missing
- **Data Preparation**: `bounding_box()`, `density_grid()` - transform untuk visualisasi
- **Modeling**: `SpatialClusterDetector` (DBSCAN), density estimation
- **Evaluation**: cluster validity (n_clusters, outlier_rate, spread_km per cluster)
- **Deployment**: realtime via FastAPI + WebSocket; integrate dengan Leaflet/Mapbox di production

## Method Monitor

Setiap komponen mengembalikan `method_monitor` dict berisi:
- `selected_method` + `why_chosen`
- `why_not_alternatives` (list dengan reason_rejected per alternative)
- `limitations`

## Cara Pakai

```python
import pandas as pd
from ml_engine.domains.geospatial import (
    SpatialAnalyzer, ChoroplethBuilder, SpatialClusterDetector,
    RegionPerformanceAnalyzer,
)

df = pd.read_csv("sample_data/geospatial/outlets.csv")

choro = ChoroplethBuilder().build(df, "city", "monthly_revenue", "sum")
clusters = SpatialClusterDetector().cluster(df, "lat", "lon", eps_km=20, min_samples=10)
perf = RegionPerformanceAnalyzer().analyze(
    df, "city",
    ["monthly_revenue", "n_customers", "avg_rating"],
    {"monthly_revenue": True, "n_customers": True, "avg_rating": True},
)
```

```typescript
import { Visualizations } from "./dist/bundle";
const choroSvg = new Visualizations.geospatial.ChoroplethMap().render(choroData);
document.getElementById("chart").innerHTML = choroSvg;
```

## Referensi Akademik

- Ester, Kriegel, Sander & Xu (1996) - DBSCAN density-based clustering
- Tobler (1970) - First Law of Geography (spatial autocorrelation)
- Anselin (1995) - Local indicators of spatial association
