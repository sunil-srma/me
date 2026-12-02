---
# PLACEHOLDER — replace with a real project. Numbers below are illustrative.

title: Lakehouse Data Platform on ADF + Databricks
summary: Replaced brittle nightly SQL exports with a metadata-driven lakehouse — Azure Data Factory orchestration, Databricks medallion layers and a PostgreSQL serving tier.
role: Architect & Tech Lead
year: 2023
stack:
  - Azure Data Factory
  - Databricks
  - PySpark
  - Delta Lake
  - PostgreSQL
  - Java
  - Spring Boot
links:
  - label: Talk slides
    url: https://example.com/lakehouse-talk
featured: true
cover: /uploads/lakehouse-platform.svg
coverAlt: Bronze, silver and gold layers flowing from source systems into a serving database.
---

## Problem

Reporting depended on 60+ hand-written SQL export jobs owned by different teams. Failures were
silent, re-runs were manual, and every new source took weeks because each pipeline was a
one-off.

## Stack & architecture

- **Metadata-driven orchestration** — a single parameterised ADF pipeline reads a control table
  (source, load type, watermark column, schedule) instead of one pipeline per table.
- **Medallion layers in Databricks** — raw ingests land in _bronze_ Delta tables, are cleaned and
  conformed in _silver_, and aggregated into business-ready _gold_ tables.
- **Incremental by default** — watermark and change-data-capture loads; full reloads are the
  exception, not the rule.
- **Serving tier** — gold tables are published to PostgreSQL, where a Spring Boot API and BI tools
  read them with predictable latency.
- **Observability** — every run writes lineage, row counts and data-quality check results to an
  audit table, with alerts on anomalies.

```sql
-- Control table that drives every ingestion run
SELECT source_system, object_name, load_type, watermark_column
FROM   ingestion_control
WHERE  is_enabled AND schedule = 'hourly';
```

## Outcomes

- Onboarding a new source went from ~3 weeks to ~2 days (configuration, not code).
- Nightly processing window shrank from 6 hours to 75 minutes with incremental loads.
- Data-quality checks caught issues before dashboards did, cutting "numbers look wrong"
  tickets by roughly two thirds.
- Mentored four engineers through their first Spark and Delta Lake projects.
