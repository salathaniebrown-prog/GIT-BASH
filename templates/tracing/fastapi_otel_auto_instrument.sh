#!/data/data/com.termux/files/usr/bin/bash
export OTEL_SERVICE_NAME="astra-fastapi-worker"
export OTEL_EXPORTER_OTLP_ENDPOINT="http://127.0.0.1:8366"
export OTEL_TRACES_SAMPLER="parentbased_traceidratio"
export OTEL_TRACES_SAMPLER_ARG="0.25"
echo "[✓] FastAPI OTel Auto-Instrumentation Env Armed -> $OTEL_EXPORTER_OTLP_ENDPOINT"
