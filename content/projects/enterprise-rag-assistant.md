---
# PLACEHOLDER — replace with a real project. Numbers below are illustrative.

title: Enterprise RAG Knowledge Assistant
summary: Retrieval-augmented assistant that answers employee questions from 40k+ internal documents with cited sources, access control and measurable answer quality.
role: Lead Architect
year: 2025
stack:
  - TypeScript
  - Node.js
  - React
  - Python
  - Databricks
  - Azure Data Factory
  - PostgreSQL
  - pgvector
links:
  - label: Architecture write-up
    url: /writing/rag-pipelines-that-dont-lie/
  - label: Source (sample)
    url: https://github.com/your-username/rag-assistant
featured: true
cover: /uploads/rag-assistant.svg
coverAlt: Diagram of the ingestion, retrieval and generation stages of the RAG assistant.
---

## Problem

Support and engineering teams spent hours every week hunting through Confluence spaces, SharePoint
folders and PDFs for answers that already existed. A previous chatbot prototype hallucinated
policy details and ignored document permissions, so it never left the pilot.

The goal: **answers people can trust** — grounded in sources, scoped to what the user is allowed to
read, and measurably better than search.

## Stack & architecture

```text
 ADF (schedule) ──► Databricks job ──► chunk + embed ──► PostgreSQL / pgvector
                                                             │
  React UI ──► Node.js API ──► hybrid retrieval (BM25 + vector, ACL filter)
                                   │
                                   └─► re-rank ──► LLM with citations ──► answer
```

- **Ingestion** — Azure Data Factory triggers a Databricks job per source. Documents are
  normalised to Markdown, split on headings (not fixed token windows), and embedded in batches.
- **Storage** — PostgreSQL with `pgvector` keeps embeddings next to document metadata and ACLs, so
  a single query can filter by permission _before_ ranking.
- **Retrieval** — hybrid search (full-text + vector) with reciprocal-rank fusion, then a
  cross-encoder re-ranker on the top 30 candidates.
- **Generation** — the prompt only contains retrieved chunks; the model must cite chunk IDs, and
  the API rejects answers whose citations don't resolve.
- **Evaluation** — a nightly job replays a curated question set and tracks groundedness and
  answer relevance, so prompt or model changes ship behind a quality gate.

## Outcomes

- Median time-to-answer for support engineers dropped from ~12 minutes to under 1 minute.
- 92% of sampled answers rated "correct and cited" in blind review (baseline chatbot: 61%).
- Zero permission leaks in the red-team test plan, thanks to ACL filtering at query time.
- The ingestion framework was reused by two other teams for their own corpora.
