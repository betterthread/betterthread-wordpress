# The Better Thread: Comment Scoring

GPLv2-or-later WordPress plugin that wraps the MIT [The Better Thread coaching widget](https://github.com/betterthread/betterthread/tree/main/packages/widget) and calls The Better Thread `/v1` API from PHP.

## Requirements

- WordPress 6.4+
- PHP 8.1+
- The Better Thread site API key and API base URL

## Setup

1. Install and activate the plugin.
2. **Settings → The Better Thread**: paste API base URL and API key, enable scoring.
3. **Test connection** should load your site policy.
4. Open a post with comments enabled; the coaching widget mounts on `#commentform`.

## Development

Source of truth for day-to-day work is this GitHub repository. WordPress.org uses SVN only as the distribution mirror when publishing.

```text
betterthread-wordpress/
  betterthread.php
  includes/
  assets/
    widget/          # vendored MIT widget (bundle + unminified TypeScript sources)
    js/betterthread-mount.js
    css/admin.css
  readme.txt
  LICENSE
```

### Sync the widget from the platform monorepo

From the sibling monorepo checkout (packages stay MIT; this plugin ships a copy):

```sh
./scripts/sync-widget.sh /path/to/betterthread-monorepo
```

Do not load the widget only from a first-party CDN. Ship the copy in `assets/widget/`.

## Behaviour

| Surface                  | Behaviour                                                                                                                       |
| ------------------------ | ------------------------------------------------------------------------------------------------------------------------------- |
| Comment form             | Vendored widget → `POST /wp-json/betterthread/v1/score`                                                                         |
| Score proxy              | Adds trusted post `contextText`, calls `POST /v1/comments/score` with Bearer key                                                |
| Submit                   | Reuses a short-lived score transient when possible; otherwise scores once                                                       |
| Enforce + failed         | Holds comment for moderation (`pre_comment_approved` → `0`)                                                                     |
| Billing / service errors | Fail open; admin notice in wp-admin                                                                                             |
| Live comment             | `PUT /v1/comments/{commentId}` when a native comment is inserted already approved, when it is approved later, and again on edit |
| Removed comment          | `DELETE /v1/comments/{commentId}` when it is unapproved, trashed, spammed, deleted, or its post is unpublished                  |

Comment-list sorting by stored score is still deferred.
