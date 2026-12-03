---
title: Future Plans
date: 2026-03-08
categories:
  - roadmap
tags:
  - planning
related:
  - title: Features
    url: /features
  - title: Components
    url: /features/components
  - title: Content Pipeline
    url: /features/content-pipeline
version: 0.3
status: draft
---

# Future Plans

This draft considers how to help readers discover useful sections within long
articles while keeping the static build portable. It outlines possible
experiments in discovery, upstream metadata, and integration. The
[feature overview](/features) describes what ships today.

## Discovery and reading

Pages already searches published text, headings, and labels. Reading cards let
readers open one authored section at a time. Future experiments can explore
section-size excerpts or cards in discovery while retaining links to the original
page and section.

## Upstream signals

If an upstream workflow supplies richer search or visual metadata, evaluate
whether a static renderer can use it without adding a model or service to each
build. The shipped search uses text and frontmatter, and themes are configured
explicitly. [Configuration](/configuration)

## Integration

Keep the content handoff an ordinary Markdown or MDX tree with portable assets.
Keep diagrams, posts, and metadata portable within the source tree. The export
should remain usable as a build step for any static host.
[Content Pipeline](/features/content-pipeline)
