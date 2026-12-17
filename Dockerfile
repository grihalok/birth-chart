# syntax=docker/dockerfile:1
# stage 1: build the town list (engine/places.json.gz) from GeoNames data
FROM python:3.11-slim AS places
WORKDIR /b
COPY requirements-build.txt build_places.py ./
RUN pip install --no-cache-dir -r requirements-build.txt && python build_places.py

# stage 1b: Arcchit's private research (grihalok/griha-lok-research), with the Render secret file research_token.
# Required (Arcchit, 18 Dec 2026): if the key is missing, the download fails or a file is missing, the build stops and
# Render keeps the live version. Someone building without the private research passes --build-arg RESEARCH_OPTIONAL=1.
FROM python:3.11-slim AS research
ARG RESEARCH_OPTIONAL=0
WORKDIR /r
COPY fetch_research.py ./
RUN --mount=type=secret,id=research_token,dst=/etc/secrets/research_token \
    if [ "$RESEARCH_OPTIONAL" = "1" ]; then python fetch_research.py /r/research; else python fetch_research.py /r/research --require; fi

# stage 2: the web app
FROM python:3.11-slim
WORKDIR /app
# Pango and HarfBuzz for WeasyPrint (the branded PDF report); the fonts are fetched into report_fonts/ below
RUN apt-get update && apt-get install -y --no-install-recommends libpango-1.0-0 libpangoft2-1.0-0 libharfbuzz-subset0 \
    && rm -rf /var/lib/apt/lists/*
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY api.py report.py report_logo.py fetch_report_fonts.py ./
RUN python fetch_report_fonts.py
COPY engine ./engine
COPY --from=research /r/research ./research
ARG RESEARCH_OPTIONAL=0
COPY --from=places /b/engine/places.json.gz ./engine/places.json.gz
COPY static ./static
# Release gate (Arcchit, 14 Dec 2026): the unit tests must pass with at least 90% coverage,
# or the image is not built and Render keeps the version that is live.
COPY tests ./tests
COPY setup.cfg requirements-test.txt ./
# the tests also check that the private files load (unless built with RESEARCH_OPTIONAL=1)
RUN pip install --no-cache-dir -r requirements-test.txt \
    && GL_REQUIRE_RESEARCH=$([ "$RESEARCH_OPTIONAL" = "1" ] && echo 0 || echo 1) python -m pytest tests -q --cov -p no:cacheprovider \
    && rm -rf tests .coverage && pip uninstall -y pytest-cov pytest coverage >/dev/null
ENV PORT=8000
EXPOSE 8000
CMD ["sh", "-c", "uvicorn api:app --host 0.0.0.0 --port ${PORT} --workers ${WEB_CONCURRENCY:-1} --proxy-headers"]
