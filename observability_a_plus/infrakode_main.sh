#!/usr/bin/env bash
export OTEL_SERVICE_NAME=astra-greensboro-node01
export OTEL_EXPORTER_OTLP_ENDPOINT=http://localhost:4318
export SPLUNK_HEC_URL=http://localhost:8088/services/collector
echo 'InfraKode + Splunk Express + OTel Zero-Code Armed'
