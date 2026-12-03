---
title: Publishing Updates
date: 2026-11-22
description: Select dated posts, publish updates, and subscribe to the site feed.
tags: [publishing, rss]
---

# Publishing Updates

Write posts alongside the rest of your Markdown. MndSite uses the same dated
selection to build the public Feed page and subscription files.

Set a valid date in each post's frontmatter. Use `feed.include` to choose which
files and directories appear in the feed. List unfinished pages under `drafts`
to keep them out of the published site and feeds.

Set `feed.path` to show a public Feed page and `rss.site_url` to publish
`rss.xml` and `feed.json`. Readers can subscribe using either URL. An adjacent
`feeds.yaml` can publish recommended subscriptions as `feeds.opml`.

See [Updates and subscriptions](/configuration#updates-and-subscriptions) for the
full configuration and examples.
