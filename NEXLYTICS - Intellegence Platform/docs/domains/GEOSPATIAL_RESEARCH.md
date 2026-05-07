# GEOSPATIAL AI RESEARCH Module - Nexlytics

End-to-end raster analysis untuk **flood classification research** menggunakan GeoTIFF dari Google Earth Engine (Sentinel-1, Sentinel-2, Landsat, DEM, dll).

## Apa yang Dibangun

### Backend Python (`ml_engine/domains/geospatial_research/`)

| Module | Fungsi |
|--------|--------|
| `RasterReader` | Baca GeoTIFF metadata + per-band stats (rasterio) |
| `RasterPreprocessor` | Reproject, resample, clip, mask, stack, to_feature_matrix, normalize |
| `SpectralIndexCalculator` | NDVI, NDWI, MNDWI, NDBI, VV/VH ratio, slope dari DEM |
| `ThresholdFloodClassifier` | Rule-based: MNDWI threshold, NDWI threshold, SAR VV threshold, combined |
| `FloodClassifier` | Supervised: RF, XGBoost, SVM, Logistic Regression |
| `ChangeDetector` | Before/after pixel-wise water mask delta |
| `FloodEvaluator` | F1, IoU, Kappa, ROC-AUC, classification report |
| `FloodResearchPipeline` | End-to-end orchestrator dengan Method Monitor |

### Backend FastAPI (`backend/app/api/geo_router.py`)

9 endpoints sesuai spec:
- `POST /api/geo/projects` — create research project (Business Understanding)
- `POST /api/geo/upload-tif` — upload GeoTIFF, auto-extract metadata
- `GET /api/geo/read-metadata/{raster_id}` — get metadata
- `POST /api/geo/extract-raster/{raster_id}` — get pixel histogram
- `POST /api/geo/preprocess` — reproject/resample/clip/feature_matrix
- `POST /api/geo/generate-indices` — calculate NDWI/MNDWI/NDVI/dll
- `POST /api/geo/train-flood-model` — train classifier
- `GET /api/geo/model-runs/{run_id}` — poll status & metrics
- `POST /api/geo/predict-flood-map` — predict raster baru
- `POST /api/geo/export-result` — download GeoTIFF/CSV/GeoJSON

### Database Schema (`backend/app/database/geo_models.py`)

4 tabel:
- `geospatial_projects` — research project per user
- `raster_files` — uploaded GeoTIFF metadata
- `raster_bands` — per-band statistics
- `flood_model_runs` — training runs + evaluation + output paths

### Frontend Visualizations (`src/visualizations/geospatial_research/`)

- `RasterMetadataCard` — show CRS, dimensions, bands table
- `SpectralIndexCard` — show formula + stats + interpretation thresholds
- `FloodResultDashboard` — KPI summary + evaluation metrics + feature importance

### Method Monitor Plain-Language (`ml_engine/method_explanations/_geospatial.py`)

7 method dengan format spec user (real math, step-by-step, interpretation, business meaning):
- `ndwi`, `mndwi`, `ndvi`, `ndbi`
- `sar_vv_threshold`
- `iou`, `cohen_kappa`

## Alur Kerja (CRISP-DM)

### 1. Business Understanding
```bash
POST /api/geo/projects
{
  "project_name": "Jakarta Flood 2024",
  "research_goal": "flood_classification",
  "study_area": "Jakarta Pusat",
  "target_classes": ["flooded", "non_flooded"],
  "aoi_geojson": {...}
}
```

### 2. Data Understanding
```bash
POST /api/geo/upload-tif?project_id=1&raster_role=input_imagery&source=sentinel-2
[multipart upload jakarta_2024_01_15.tif]

GET /api/geo/read-metadata/1
# Response: CRS, width, height, bands [{name, min, max, mean, std, nodata%}]
```

### 3. Data Preparation
```bash
POST /api/geo/preprocess?raster_id=1&operation=reproject&target_crs=EPSG:32748
POST /api/geo/preprocess?raster_id=1&operation=clip&bbox=[106.7,-6.3,106.9,-6.1]
POST /api/geo/generate-indices
{
  "raster_id": 1,
  "indices": ["ndwi", "mndwi", "ndvi"],
  "band_mapping": {"red": 3, "green": 2, "nir": 4, "swir": 11}
}
```

### 4. Modeling
```bash
POST /api/geo/train-flood-model
{
  "project_id": 1,
  "model_name": "random_forest",
  "features": ["ndwi", "mndwi", "vv", "slope"],
  "target_raster_id": 2
}
```

### 5. Evaluation
Otomatis dilakukan saat training. Hasilnya:
- F1 / IoU / Kappa
- Confusion matrix
- ROC-AUC (untuk binary)
- Feature importance
- Method Monitor reasoning per step

### 6. Deployment
```bash
POST /api/geo/predict-flood-map
{"run_id": 1, "raster_id": 5}

POST /api/geo/export-result
{"run_id": 1, "format": "geotiff"}
# / "csv" / "geojson"
```

## Cara Menjalankan

### 1. Install dependency
```bash
pip install rasterio rioxarray xarray geopandas shapely
# Optional advanced: prophet, xgboost, deep learning libs
pip install xgboost
```

### 2. Run backend
```bash
cd backend
uvicorn app.main:app --reload --port 8000
# Buka http://localhost:8000/docs
```

### 3. Test pipeline (Python)
```python
from ml_engine.domains.geospatial_research import FloodResearchPipeline
import numpy as np

# Synthetic bands untuk testing
H, W = 256, 256
bands = {
    "green": np.random.uniform(0, 0.6, (H, W)),
    "nir": np.random.uniform(0, 0.6, (H, W)),
    "swir": np.random.uniform(0, 0.5, (H, W)),
    "vv": np.random.normal(-12, 3, (H, W)),
}

pipeline = FloodResearchPipeline()
result = pipeline.run_unsupervised(bands, method="combined")
print(f"Flooded: {result['classification']['flooded_percentage']}%")
```

### 4. Frontend integration
```typescript
import { Visualizations } from "/dist/bundle.js";
const card = new Visualizations.geospatial_research.RasterMetadataCard();
const svg = card.render(metadata);
document.getElementById("raster-info").innerHTML = svg;
```

## Library Backend

Semua dependencies sudah di-handle dengan **graceful degradation**: kalau `rasterio` belum terinstall, modul return mock metadata sehingga developer bisa tetap test pipeline structure.

Required for production:
- **rasterio** — read/write GeoTIFF (WAJIB untuk production)
- **rioxarray + xarray** — labeled multi-dimensional arrays
- **geopandas + shapely** — vector AOI handling
- **scikit-learn** — RF, SVM, Logistic Regression
- **numpy, pandas** — array operations

Optional:
- **xgboost** — high-accuracy classification
- **rasterio-rio-cogeo** — Cloud-Optimized GeoTIFF
- **folium** — interactive maps di frontend

## Standar Akademik

Setiap method mendukung Method Monitor dengan 8-section explanation (sesuai spec):
1. Method
2. Goal / Purpose
3. Why this method
4. Why not other methods
5. Real Mathematical Explanation (bahasa Indonesia, tanpa LaTeX abstrak)
6. Variable Meaning
7. Step-by-Step Calculation (dengan angka)
8. Result Interpretation + Business Meaning

**Referensi key**:
- McFeeters (1996) — NDWI
- Xu (2006) — MNDWI
- Tucker (1979) — NDVI
- Twele et al. (2016) — Sentinel-1 flood mapping
- Landis & Koch (1977) — Cohen's Kappa interpretation

## Advanced Features (Selesai Dibangun)

### 1. U-Net Deep Learning (PyTorch)

**Files**: `unet_model.py`, `unet_trainer.py`

Architecture: Encoder-Decoder dengan skip connections (Ronneberger et al., 2015). Default 7.7M parameters.

```python
from ml_engine.domains.geospatial_research import build_unet, UNetTrainer

unet = build_unet(in_channels=4, out_channels=1, base_filters=64)
if unet["available"]:
    print(f"Model: {unet['n_parameters_human']} parameters")

trainer = UNetTrainer(in_channels=4, learning_rate=1e-3, loss_type="bce_dice")
setup = trainer.setup()
# trainer.train_one_epoch(model, dataloader, optimizer, loss_fn, device)
# trainer.evaluate(model, dataloader, loss_fn, device)
# trainer.predict(model, image_tensor, device, threshold=0.5)
```

**Loss functions tersedia**: `bce_dice` (default), `dice`, `focal`, `bce`

**Install**: `pip install torch torchvision`

### 2. Google Earth Engine Integration

**File**: `gee_integration.py`

```python
from ml_engine.domains.geospatial_research import GEEIntegration

gee = GEEIntegration()
gee.initialize()

s2 = gee.fetch_sentinel2_composite(
    bbox=(106.7, -6.3, 106.9, -6.1),
    start_date="2024-01-01",
    end_date="2024-01-31",
    max_cloud_cover=20.0,
)

mndwi = gee.compute_mndwi_server_side(s2["ee_image"])
url = gee.get_download_url(mndwi["ee_index"], bbox=(106.7,-6.3,106.9,-6.1))
gee.export_to_drive(mndwi["ee_index"], bbox=..., description="jakarta_mndwi")
```

**Setup**:
```bash
pip install earthengine-api
earthengine authenticate
```

### 3. Leaflet Interactive Map

**Files**: `LeafletMap.ts`, `FloodMapViewer.ts`, `flood-research.html`

Live demo HTML page dengan dark theme Leaflet, layer control, stats overlay, click info, AOI boundary + flood polygons, Method Monitor sidebar.

```bash
# Quick start
open flood-research.html

# Atau via FastAPI
uvicorn app.main:app --reload --port 8000
# Buka http://localhost:8000/static/flood-research.html
```

## Production Features (Selesai)

### 4. Pre-trained U-Net dengan Transfer Learning (Sen1Floods11)

**Files**: `sen1floods11_dataset.py`, `transfer_learning.py`

Sen1Floods11 (Bonafilia et al., 2020) adalah dataset benchmark dengan 4831 patches global flood mapping (S1 SAR + S2 optical + ground truth).

```python
from ml_engine.domains.geospatial_research import (
    Sen1Floods11Dataset, TransferLearningManager, list_available_pretrained,
)

# Setup
mgr = TransferLearningManager(checkpoint_dir="./checkpoints")

# Load pretrained
from ml_engine.domains.geospatial_research import build_unet
unet = build_unet(in_channels=6)  # S1+S2 fusion
mgr.load_checkpoint("checkpoints/sen1floods11_unet_fusion.pt", unet["model"])

# Adapt input channels jika berbeda (e.g., from 6 ke 4)
mgr.adapt_input_channels(unet["model"], new_in_channels=4)

# Freeze encoder untuk fine-tuning awal
mgr.freeze_encoder(unet["model"])

# ... train decoder dengan lr 1e-3, 5-10 epoch
# ... unfreeze: mgr.unfreeze_all(unet["model"]), lr 1e-4, full fine-tune
```

**Pretrained models registered** (download dari Zenodo/GitHub):
- `sen1floods11_unet_s2`: S2 only (4 channel), expected IoU 0.74
- `sen1floods11_unet_s1`: S1 SAR only (2 channel), expected IoU 0.71
- `sen1floods11_unet_fusion`: S1+S2 fusion (6 channel), expected IoU 0.79 ★ recommended

### 5. GeoServer Integration (WMS/WMTS Serving)

**File**: `geoserver_integration.py`

Publish flood mask GeoTIFF ke web service standar OGC. Compatible dengan Leaflet, Mapbox, QGIS, ArcGIS.

```python
from ml_engine.domains.geospatial_research import GeoServerClient, quick_publish_flood_layer

# Setup GeoServer (Docker)
# docker run -p 8080:8080 docker.osgeo.org/geoserver:latest

# Publish lengkap (workspace + layer + style)
result = quick_publish_flood_layer(
    geoserver_url="http://localhost:8080/geoserver",
    workspace="jakarta_flood",
    layer_name="flood_mask_jan2024",
    geotiff_path="./outputs/flood_mask.tif",
    style=True,  # auto-apply Nexlytics flood color ramp SLD
)
print(result["leaflet_integration"]["snippet"])
# Output: L.tileLayer.wms('http://localhost:8080/geoserver/jakarta_flood/wms', {...})
```

WMS URL bisa langsung di-load di Leaflet, QGIS, atau client GIS apapun.

### 6. Time-Series Flood Evolution Animation

**Files**: `time_series_flood.py`, `src/visualizations/geospatial_research/TimeSeriesAnimator.ts`

Track perubahan banjir over time + animate di Leaflet map dengan playback control.

```python
from ml_engine.domains.geospatial_research import TimeSeriesFloodTracker

tracker = TimeSeriesFloodTracker()

# Add frames untuk multiple timestamps
for date in ["2024-01-01", "2024-01-08", "2024-01-15", "2024-01-22", "2024-01-29"]:
    flood_mask = ... # numpy array atau path GeoTIFF
    tracker.add_frame(
        timestamp=date,
        flood_mask=flood_mask,
        bounds=(106.7, -6.3, 106.9, -6.1),
        wms_url=f"http://geoserver/wms?LAYERS=flood_{date}",
    )

# Get summary
evolution = tracker.get_evolution_summary()
print(f"Peak flood: {evolution['peak_flood']['timestamp']} ({evolution['peak_flood']['flooded_percentage']}%)")

# Generate animation JSON untuk frontend
animation = tracker.to_animation_json()
# Send ke browser, dimuat oleh TimeSeriesAnimator
```

**Frontend (Leaflet)**:
```typescript
import { Visualizations } from "/dist/bundle.js";
const Animator = Visualizations.geospatial_research.TimeSeriesAnimator;

const animator = new Animator({
  containerId: "flood-map",
  durationMsPerFrame: 800,
  autoPlay: true,
  loop: true,
}, leafletMap);

animator.load(animationJson);  // dari Python output
```

**Live demo**: `flood-research.html` sudah include time-series control di pojok kanan-bawah peta — playback, slider, evolution chart, phase indicator (rising/peak/receding), peak flood callout.

## Roadmap (Future)

- [ ] Cloud masking otomatis (sentinel2-cloudless)
- [ ] DEM-based flood susceptibility (TWI, SPI)
- [ ] Multi-year flood pattern climatology
- [ ] WebGL-based raster rendering untuk real-time analytics
