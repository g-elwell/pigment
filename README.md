<p align="center">
  <img src="docs/design/pigment-mark.svg" width="80" height="80" alt="Pigment logo" />
</p>

<h1 align="center">Pigment</h1>

<p align="center"><strong>Design your WordPress theme, in WordPress.</strong></p>
<p align="center">A visual workspace for native design tokens, responsive previews and draft styles — without a separate theme format or rendering engine.</p>

<p align="center">
  <a href="https://playground.wordpress.net/?blueprint-url=https%3A%2F%2Fraw.githubusercontent.com%2Fg-elwell%2Fpigment%2Fplayground-build%2Fplayground.zip"><strong>Try Pigment in your browser</strong></a> ·
  <a href="#features">Features</a> ·
  <a href="#getting-started">Getting started</a> ·
  <a href="#ai-and-agents">AI and agents</a> ·
  <a href="#development">Development</a>
</p>

[![Build](https://github.com/g-elwell/pigment/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/g-elwell/pigment/actions/workflows/ci.yml)
[![Playground smoke](https://github.com/g-elwell/pigment/actions/workflows/playground-smoke.yml/badge.svg?branch=main)](https://github.com/g-elwell/pigment/actions/workflows/playground-smoke.yml)
[![Licence](https://img.shields.io/github/license/g-elwell/pigment)](LICENSE.txt)
<!-- BEGIN GENERATED METADATA -->
![Version](https://img.shields.io/badge/version-0.2.0-blue)
![WordPress requirement](https://img.shields.io/badge/WordPress-7.1%2B-blue)
![PHP requirement](https://img.shields.io/badge/PHP-8.0%2B-blue)
<!-- END GENERATED METADATA -->

> **Development preview.** Try on a disposable site. The [release validation gate](docs/VALIDATION.md) is not yet complete; production use is not recommended.

[![Pigment's responsive canvas in WordPress](https://raw.githubusercontent.com/g-elwell/pigment/playground-build/readme/homepage.png)](https://playground.wordpress.net/?blueprint-url=https%3A%2F%2Fraw.githubusercontent.com%2Fg-elwell%2Fpigment%2Fplayground-build%2Fplayground.zip)

*Real browser captures from successful Playground smoke tests; [capture provenance](https://github.com/g-elwell/pigment/blob/playground-build/readme/BUILD.txt). Images appear once the first documentation-enabled smoke run succeeds.*

## Why Pigment?

Designers and theme developers can see representative site content, explore native style targets and refine a design system in one workspace. Draft changes can be explored independently of live styles, and publication remains native WordPress Global Styles. Pigment extends WordPress rather than replacing the Site Editor, theme format or rendering engine.

## Features

<!-- BEGIN GENERATED FEATURES -->
### Design system

- **Design tokens** — Edit native colour and gradient palettes, typography, spacing and shadow presets while retaining preset identity.
- **Global and block styles** — Inspect and edit global, element and block styles, with property-level reset, undo and redo, and advanced JSON editing.
- **Style isolation** — Explore element and block specimens independently of existing preview frames, including supported interaction states.

### Canvas and compositions

- **Visual canvas** — Arrange responsive preview frames, compare desktop, tablet and mobile layouts, and switch between Focus and Canvas views.
- **Native content and compositions** — Preview blocks, patterns, pages, templates and template parts; edit private block compositions without changing source content.

### Design lifecycle and preview

- **Draft and live designs** — Save independent native Global Styles drafts, switch designs, and explicitly publish with revision checks.
- **Frontend browsing preview** — Browse the site with a saved draft applied in an authenticated, temporary browser session.

### AI and automation

- **Native style discovery** — Read native theme context, declared style origins and resolved configuration through WordPress abilities.
- **Contextual editor abilities** — Read the active editor context, navigate style targets and make undoable local style changes through native client abilities.
<!-- END GENERATED FEATURES -->

<details>
<summary>More views from the live WordPress demo</summary>

**Style guide — native editor and frontend**

![Editor and frontend style guide](https://raw.githubusercontent.com/g-elwell/pigment/playground-build/readme/style-guide.png)

**Isolated button style specimens**

![Button style isolation](https://raw.githubusercontent.com/g-elwell/pigment/playground-build/readme/isolate-button.png)

</details>

## Getting started

### Try it without installing anything

[**Launch the WordPress Playground demo**](https://playground.wordpress.net/?blueprint-url=https%3A%2F%2Fraw.githubusercontent.com%2Fg-elwell%2Fpigment%2Fplayground-build%2Fplayground.zip)

The demo opens Pigment in a disposable WordPress site with Twenty Twenty-Five and sample content. Nothing touches your own website.

1. Open the canvas to compare desktop, tablet and mobile views.
2. Select a design token or global style and inspect its controls.
3. Create a draft before experimenting with changes.
4. Save the draft; use Preview site to explore it on the frontend. Follow the preview/cache guidance below for real sites.

The [published bundle provenance](https://github.com/g-elwell/pigment/blob/playground-build/BUILD.txt) identifies its source commit. Failed builds leave the previous preview intact.

### Install on a test site

On a disposable WordPress 7.1+ installation with PHP 8.0+ and an active block theme, upload the supplied preview ZIP via Plugins → Add New → Upload Plugin. Activate it and open Appearance → Pigment. Use the canonical CI-built plugin ZIP and do not use it on production until the release checks pass.

### Upgrading from the earlier WPigma preview

The technical naming change introduces new plugin, REST, ability, browser-storage and canvas metadata identifiers. Existing installations must deactivate the previous plugin before installing Pigment. Published Global Styles and native style draft posts are unaffected; existing personal canvases and sidebar preferences are not automatically migrated. Update external integrations and cache bypass rules to use the new identifiers.

## AI and agents

Pigment exposes native server abilities and contextual client abilities rather than requiring its own AI provider. Agents can discover styles, work on explicit saved drafts and manage personal canvases; local editor operations are undoable and never implicitly persist or publish.

- [Capability map](docs/features.json) — product capabilities, source entry points, related tests and ability IDs.
- [Agent instructions](AGENTS.md) — engineering contracts and delivery workflow.
- [Architecture](docs/ARCHITECTURE.md) — native style model, ability contracts and examples.
- [Validation](docs/VALIDATION.md) — existing evidence and outstanding runtime checks.

Use the WordPress native ability registry to discover actual schemas and permissions at runtime. The feature map is a repository navigation aid, not a replacement for runtime discovery.

## Development

```sh
pnpm install --frozen-lockfile
pnpm run build
pnpm run env:start
```

WordPress Scripts is the canonical JavaScript build system; its default dependency extraction and generated asset manifest are used. Node 22+ is required. No Composer runtime autoloader is needed. `composer install` installs PHP coding-standard tooling. Use the pinned pnpm version declared in package.json (enable Corepack with `corepack enable` or install that version of pnpm). Commit lockfile changes whenever dependencies change.

```sh
pnpm run test:unit
php tests/php-smoke.php
pnpm run lint:js
pnpm run lint:css
composer lint
pnpm run plugin-zip
```

For a clean local installation, `wp-env` provides the WordPress runtime. Use an active block theme; the plugin does not manage classic themes. See `docs/VALIDATION.md` for the integration gate.

To run the same bundle locally (including for private development):

```sh
pnpm install --frozen-lockfile
pnpm run build
pnpm run plugin-zip
python3 playground/build-bundle.py pigment.zip /tmp/pigment-playground.zip
pnpm dlx @wp-playground/cli --blueprint=/tmp/pigment-playground.zip server
```

### Documentation and design review

- `pnpm run docs:generate` — update generated README sections.
- `pnpm run docs:check` — verify feature references, ability inventory and generated content.
- [Interface design system](DESIGN.md) · [Design review tooling](docs/design/README.md) · [Storybook](https://g-elwell.github.io/pigment/) · [Review gallery](https://g-elwell.github.io/pigment/review/).
- [Published Playground smoke workflow](https://github.com/g-elwell/pigment/actions/workflows/playground-smoke.yml) captures screenshots of the real application and refreshes README assets after a successful current-bundle run. Storybook fixtures are not live WordPress evidence.

## Scope and limits

This is a development preview, not a production release. It does not yet guarantee full theme.json schema coverage, computed CSS inheritance, native rendering parity, instant front-end updates, native multi-frame rendering parity, full theme-file export, template editing, or comprehensive browser compatibility. Canvas is initially limited to 16 frames and 1 MB of persisted configuration, with 256 KB per front-end block fragment; dimensions can be changed in the frame settings dialog (not by dragging resize handles). The entity selector initially loads up to 100 published records per content type. The layout is personal, not shared or collaborative; concurrent edits in different browser tabs are last-write-wins. Canvas scroll offset is not persisted. Real multi-frame performance has not been profiled. Unsupported properties are preserved in draft JSON; native WordPress may normalise or discard them during publication. The raw JSON editor is a fallback, not full visual coverage.

The front-end preview is a privileged view of the real site. Configure any CDN, reverse proxy or advanced page cache to bypass logged-in requests, `pigment_preview` query requests and the `pigment_site_preview_*` cookie before PHP executes. Persistent full-site preview is disabled when an external object cache is active unless the operator explicitly defines `PIGMENT_ALLOW_PERSISTENT_PREVIEW_CACHE` as true after validating cache isolation. Full-site preview is frontend-only and does not change the native editor's published style state. WordPress cannot override a cache hit before PHP executes. A site's own JavaScript may still have side effects. Never treat the iframe as a security sandbox for untrusted themes or plugins. Same-origin admin and site cookies are required for front-end preview.

## Licence

GPL v2 or later; see LICENSE.txt. Derived from the source snapshot supplied by its original contributor. Original upstream commit: `23807fd51cc1e49644ff1a0ab0d79f85a4e7dc9d`. The supplied archive has no upstream Git history.
