---
title: Deployment
categories:
  - features
tags:
  - static-hosting
  - containers
readability: 80
reading_cards_depth: 3
related:
  - title: Configuration
    url: /configuration
  - title: Content Pipeline
    url: /features/content-pipeline
version: 0.3
status: stable
---

# Deployment

Build a static export locally or in a container, then publish it with your hosting
workflow. This guide covers the included workflow, deployment subpaths, and the public
URLs used by feeds. The output defaults to `dist/` beside the YAML config.

## Host the export

Serve the build output as a directory, including `_next/`, copied assets, and any
enabled feed files. Preserve directory URLs such as `/guide/`, backed by
`guide/index.html`.

For hosting under a path such as `https://example.org/project/`, set
`BASE_PATH=/project` during the production build. When subscriptions are enabled,
set `rss.site_url: https://example.org/project/` as well. `BASE_PATH` prefixes site
routes and assets, and `rss.site_url` sets the absolute URLs used in subscriptions.
Leave `BASE_PATH` unset for an export hosted at the domain root.

## Full pipeline in CI

Run the build after the content tree and site config are available:

```bash
node scripts/cli.js build --config mndsite.yaml
```

Publish the configured output directory in the next CI step. Use `--content`
if your workspace uses a separate prepared directory.

## Included deployment workflow

The included [workflow](https://github.com/kotulc/mndsite/blob/main/.github/workflows/deploy.yml)
runs on pushes to `main` and can also be run manually. It installs dependencies,
runs the CLI, verifies the standard docs export with smoke tests, and uploads
`dist/`. Separate jobs deploy that artifact and publish the container's
`latest` tag.

### One-time setup

1. Enable workflow-based deployment in the repository’s static hosting settings.
2. For a project site served under the repository slug, set the Actions
   variable `BASE_PATH` to that subpath, for example `/mndsite`.
3. Push to `main` or run the workflow manually and check the result in **Actions**.

### Repository variables

| Variable | Default | Purpose |
|---|---|---|
| `CONTENT_SOURCE` | Use YAML `content` | Optional path to a different content tree, relative to the workspace |
| `BASE_PATH` | Empty | Prefix for routes and assets on project sites |

The included workflow uploads `./dist`. Update the artifact path in your workflow
if you change where the renderer writes the export.

## Container build

From the workspace containing the config and content, run:

```bash
docker run --rm -v "${PWD}:/workspace" ghcr.io/kotulc/mndsite:latest \
  build --config /workspace/mndsite.yaml
```

In PowerShell, run the command on one line or use a backtick as the continuation
character. For a locally built image, run `docker build -t mndsite .` from the
renderer checkout and use `mndsite` as the image name.

Keep the output directory under the mount to retrieve it on the host. Use
`-e BASE_PATH=/project` before the image name to pass a deployment subpath.

### Publishing the image

The tag workflow builds and pushes `ghcr.io/<owner>/<repository>:<tag>` and
`ghcr.io/<owner>/<repository>:latest` when a `v*` Git tag is pushed.
The included Pages workflow also publishes `ghcr.io/<owner>/mndsite:latest`.

## Local build

```bash
node scripts/cli.js build --config mndsite.yaml
npm run preview
```

Omit `BASE_PATH` for this root-hosted preview. `npm run preview` serves `dist/`
from the renderer checkout. Serve a different output directory directly if you
used a custom YAML `output` or a CLI override.
