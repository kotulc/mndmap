# Bug review notes

This is a status check on the November 2026 source review. The numbering from
that review is retained here. The current behavior below was checked against
the code and tests.

| # | Status | Current behavior |
|---|---|---|
| 1 | Documentation corrected | The Pages workflow publishes `latest`, and the tag workflow publishes both the named tag and `latest`. |
| 2 | Retired | Git-backed version inference and history were retired. Authored versions may still appear as a facet. |
| 3 | Compatibility behavior | The generated `site.config.js` is tracked. Direct ingest can use it when the root YAML is absent. |
| 4 | Documentation corrected | The default facets are `categories`, `tags`, and `status`. The default tags label is `Tag`. Sidebar groups were retired. |
| 5 | Configuration limitation | Custom facet definitions merge with the three default facets. |
| 6 | Fixed | Watch uses the selected YAML and content path, watches content directories recursively, and reports ingest failures. |
| 7 | Partially addressed | Build, ingest, and watch share the YAML resolver. The entry points retain their command syntax. |
| 8 | Fixed | Generated index titles are safely quoted. |
| 9 | Known limitation | EXIF cleanup for legacy image directories scans the directory's immediate JPEG entries. |
| 10 | Replaced | Generated post cards use `post-feed.json` and the current Feed configuration. |
| 11 | Fixed | The theme package is declared directly in the build manifest. |

See the [published configuration guide](docs/configuration.md) for current settings.
