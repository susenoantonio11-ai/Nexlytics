# NEXLYTICS Backend Dockerfile
FROM python:3.11-slim

WORKDIR /app

# System deps
RUN apt-get update && apt-get install -y --no-install-recommends \
    build-essential \
    && rm -rf /var/lib/apt/lists/*

# Python deps
COPY backend/requirements.txt ./backend/requirements.txt
RUN pip install --no-cache-dir -r backend/requirements.txt

# Copy source
COPY backend/ ./backend/
COPY ml_engine/ ./ml_engine/
COPY sample_data/ ./sample_data/
COPY *.html ./
COPY nexlytics_logo.svg ./
COPY "LOGO FINAL.png" ./

# Runtime
ENV PYTHONUNBUFFERED=1
ENV PYTHONPATH=/app:/app/backend
EXPOSE 8000

CMD ["uvicorn", "backend.app.main:app", "--host", "0.0.0.0", "--port", "8000"]
