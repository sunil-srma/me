---
# PLACEHOLDER — replace with a real project. Numbers below are illustrative.

title: Order Management Platform Modernisation
summary: Broke a monolithic Java order system into domain services with an Angular and React front end, keeping the business running through a strangler-fig migration.
role: Senior Full-stack Engineer
year: 2020
stack:
  - Java
  - Spring Boot
  - Angular
  - React
  - Node.js
  - MongoDB
  - PostgreSQL
  - Kafka
links: []
featured: false
---

## Problem

A ten-year-old monolith handled orders, inventory and invoicing. Deployments were monthly, a bug in
invoicing could take down checkout, and the UI could not be changed without touching the backend.

## Stack & architecture

- **Strangler-fig migration** — an API gateway routed traffic per endpoint, so each capability
  could move to a new service without a big-bang cut-over.
- **Domain services** — Spring Boot services for orders and invoicing on PostgreSQL; a Node.js
  catalogue service on MongoDB where the product schema varied per category.
- **Events, not shared tables** — services publish domain events to Kafka instead of reading each
  other's databases.
- **Front end** — the existing Angular back-office stayed; new customer-facing flows were built in
  React and embedded behind the same gateway.

## Outcomes

- Release cadence went from monthly to several times a week per service.
- Checkout stayed up through two invoicing incidents that would previously have been outages.
- p95 order-placement latency improved by ~40% after moving hot reads off the monolith.
