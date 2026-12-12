<p align="center">
  <img src="docs/design/pigment-readme-mark.svg" width="80" height="80" alt="Pigment logo" />
</p>

<h1 align="center">Pigment</h1>

<p align="center"><strong>Design your WordPress theme, in WordPress.</strong></p>
<p align="center">A visual canvas for design tokens, responsive previews and draft styles, built on native WordPress Global Styles.</p>

<p align="center">
  <a href="https://playground.wordpress.net/?blueprint-url=https%3A%2F%2Fraw.githubusercontent.com%2Fg-elwell%2Fpigment%2Fplayground-build%2Fplayground.zip"><img alt="Try in WordPress Playground" src="https://img.shields.io/badge/Try%20in-WordPress%20Playground-3858E9?logo=wordpress&logoColor=white&style=for-the-badge" /></a>
</p>

<p align="center">
  <a href="#features">Features</a> · <a href="https://github.com/g-elwell/pigment/tree/playground-build/readme">Theme gallery</a> · <a href="#getting-started">Getting started</a> · <a href="#ai-and-agents">AI and agents</a> · <a href="#development">Development</a>
</p>

[![Tests](https://img.shields.io/github/actions/workflow/status/g-elwell/pigment/ci.yml?branch=main&label=tests)](https://github.com/g-elwell/pigment/actions/workflows/ci.yml)
[![Licence](https://img.shields.io/github/license/g-elwell/pigment)](LICENSE.txt)
<!-- BEGIN GENERATED METADATA -->
![Version](https://img.shields.io/badge/version-0.2.0-blue)
![WordPress requirement](https://img.shields.io/badge/WordPress-7.1%2B-blue)
![PHP requirement](https://img.shields.io/badge/PHP-8.0%2B-blue)
<!-- END GENERATED METADATA -->

> **Development preview** — try on a disposable site, not production.

<!-- BEGIN GENERATED DEMO -->
[![Pigment product walkthrough](https://raw.githubusercontent.com/g-elwell/pigment/playground-build/readme/walkthrough.gif)](https://raw.githubusercontent.com/g-elwell/pigment/playground-build/readme/walkthrough.mp4)

[Watch the full video](https://raw.githubusercontent.com/g-elwell/pigment/playground-build/readme/walkthrough.mp4)
<!-- END GENERATED DEMO -->

[Explore the theme screenshot gallery](https://github.com/g-elwell/pigment/tree/playground-build/readme) — compare the same workspace across native block themes.

## Features

<!-- BEGIN GENERATED FEATURES -->
### Canvas and compositions

- **Visual canvas** — Compare responsive layouts and interaction states on a free-position canvas.
- **Native content and compositions** — Preview real pages, patterns and templates; build private compositions.

![Responsive desktop, tablet and mobile canvas with frame inspector](https://raw.githubusercontent.com/g-elwell/pigment/playground-build/readme/canvas.png)

### Design system

- **Design tokens** — Manage colours, gradients, typography, spacing and shadows.

![Design tokens and the native style inspector](https://raw.githubusercontent.com/g-elwell/pigment/playground-build/readme/design-tokens.png)

### Style inspection

- **Global and block styles** — Edit global and block styles with reset, undo and redo.
- **Style isolation** — Inspect individual style targets and interaction states.

![Button element styles and interaction states](https://raw.githubusercontent.com/g-elwell/pigment/playground-build/readme/block-styles.png)

### Design lifecycle and preview

- **Draft and live designs** — Create draft designs and publish explicitly.
- **Frontend browsing preview** — Browse your site with draft styles applied.

![Explicit draft publication confirmation](https://raw.githubusercontent.com/g-elwell/pigment/playground-build/readme/publication-confirmation.png)

### AI and automation

- **Native style discovery** — Discover native styles and theme context through WordPress abilities.
- **Contextual editor abilities** — Let agents navigate and make undoable editor changes.
<!-- END GENERATED FEATURES -->

## Getting started

- **Try it:** [WordPress Playground](https://playground.wordpress.net/?blueprint-url=https%3A%2F%2Fraw.githubusercontent.com%2Fg-elwell%2Fpigment%2Fplayground-build%2Fplayground.zip) opens a disposable WordPress 7.2 site with Pigment, sample content and five block themes. Switch via **Appearance → Themes** (use the back arrow in Pigment).
- **Install it:** download the plugin ZIP from a successful [build](https://github.com/g-elwell/pigment/actions/workflows/ci.yml), upload and activate it, then open **Appearance → Pigment**. Requires an active block theme.

Create a draft before experimenting, then use **Preview site** to browse your changes. See [preview safety and known limits](docs/USAGE.md) before using a real site.

## AI and agents

Pigment exposes native WordPress abilities for style discovery, draft editing, canvas management and local editor actions. It does not require a proprietary AI service.

[Feature map](docs/features.json) · [AGENTS.md](AGENTS.md) · [Architecture and ability examples](docs/ARCHITECTURE.md)

## Development

Node 22+ and the pinned pnpm version are required.

```sh
corepack enable
pnpm install --frozen-lockfile
pnpm run build
pnpm run env:start
```

[Development guide](docs/DEVELOPMENT.md) · [Storybook](https://g-elwell.github.io/pigment/) · [Design gallery](https://g-elwell.github.io/pigment/review/) · [Release validation](docs/VALIDATION.md)

## Licence

[GPL v2 or later](LICENSE.txt).
