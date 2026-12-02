# stage 1: build the town list (engine/places.json.gz) from GeoNames data
FROM python:3.12-slim AS places
WORKDIR /b
COPY requirements-build.txt build_places.py ./
RUN pip install --no-cache-dir -r requirements-build.txt && python build_places.py

# stage 2: the web app
FROM python:3.12-slim
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY api.py ./
COPY engine ./engine
COPY --from=places /b/engine/places.json.gz ./engine/places.json.gz
COPY static ./static
ENV PORT=8000
EXPOSE 8000
CMD ["sh", "-c", "uvicorn api:app --host 0.0.0.0 --port ${PORT} --workers ${WEB_CONCURRENCY:-1} --proxy-headers"]
