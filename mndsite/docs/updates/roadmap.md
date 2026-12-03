---
date: 2026-03-08
version: 0.3
status: draft
---

# Roadmap

This draft describes the direction for reading and publishing. It builds on
section cards and search, with room to bring more article context into discovery
while preserving the source tree and heading links. The
[feature overview](/features) describes what ships today.

## Current foundation

- Portable Markdown and MDX rendering with a folder-based navigation tree.
- Site-wide discovery, reading cards, and shareable search and label filters.
- Dated post cards, RSS, JSON Feed, and optional OPML recommendations.
- Reproducible static export through the CLI, containers, and CI.

## Long-term reading experience

Treat long documents as sequences of short sections. The article keeps the full
text and stable heading anchors, while the first card, the **Continue reading**
hint, and search deep links guide readers through it.

A future experiment could bring selected sections into the Pages view. It should
keep the original document and navigation context easy to reach and preserve
the contract for dated posts and subscriptions.

## Publishing boundary

Keep site organization and metadata decisions in the source tree or upstream.
MndSite can make the static export easy to integrate with more hosting workflows.
[Renderer Architecture](/specifications/specification)
