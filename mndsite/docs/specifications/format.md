---
title: Spec Format
categories:
  - spec
version: 0.3
status: stable
---

# Feature Specification

Use specifications for behavior that an author, reader, or downstream tool can
rely on. Link to the tests that verify it and to the guide that explains how to use it.

## Development Process

1. Record the expected behavior and public input or output.
2. Identify the tests that verify the contract.
3. Run the relevant tests, and build the docs export when changing a published behavior.
4. Keep usage and examples in the guides, with contracts and edge cases in the specs.

## Markdown Format

```markdown
---
title: Feature Name
categories:
  - spec
---

# Feature Name

Describe the feature and its inputs and outputs.

## Requirements

1. Describe observable behavior.

## Test Cases

- Link the test or name the build check that verifies it.
```

## Current Specs

- [Renderer Architecture](/specifications/specification)
- [Ingest Pipeline](/specifications/pipeline/ingest-pipeline)
- [Metadata Contract](/specifications/metadata)
- [Navtree Naming](/specifications/navtree-naming)
- [Page Metadata](/specifications/page-metadata)
- [Site Configuration](/specifications/site-configuration)
- [Feed Selection](/specifications/pipeline/dir-feed)

## Pipeline context

The renderer takes a publication-ready content tree. Build fixtures cover the same ingest contract for nested pages, assets, and metadata.
