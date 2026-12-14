# Development guide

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

For a clean local installation, `wp-env` provides the WordPress runtime. Use an active block theme; the plugin does not manage classic themes. See [release validation](VALIDATION.md) for the integration gate.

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
- [Acceptance testing](ACCEPTANCE.md) — curated native journeys, change visibility and selective recording.
- [Interface design system](../DESIGN.md) · [Design review tooling](design/README.md) · [Storybook](https://g-elwell.github.io/pigment/) · [Review gallery](https://g-elwell.github.io/pigment/review/).
- [Published Playground smoke workflow](https://github.com/g-elwell/pigment/actions/workflows/playground-smoke.yml) validates the published demo automatically. To refresh the public README screenshots and walkthrough, select **Run workflow** on `main`. **Record and publish README screenshots, walkthrough and theme gallery** is enabled by default for manual runs; turn it off for smoke-only validation. Automatic runs never regenerate media. The run name and summary distinguish smoke-only validation from media publication. A requested publication against a stale bundle fails explicitly and preserves previous assets. PRs never run the walkthrough or theme-gallery capture scenarios, even when their source changes. Candidate validation runs the native WordPress homepage and responsive acceptance tests only; media-only scenario changes do not trigger candidate validation. Media scenarios are selected only by the explicit media workflow. Diagnostic test evidence is retained. The public [theme gallery](THEME-GALLERY.md) embeds the images from `playground-build/readme/themes/`; the opt-in run also publishes a relative-link Markdown index alongside those files. Gallery captures must be excluded when locating the main README screenshots, because their filenames can overlap. Leave `build_ref` empty to capture the current published bundle. The interaction-state capture uses a disposable native draft with explicit demo colours and focus outlines; routine smoke tests retain the unmodified theme.

## Source attribution

Derived from the source snapshot supplied by its original contributor. Original upstream commit: `23807fd51cc1e49644ff1a0ab0d79f85a4e7dc9d`. The supplied archive has no upstream Git history.

### Playground theme selection

The demo Blueprint runs WordPress 7.2 with Twenty Twenty-Five active to keep the existing reference tests and screenshots comparable. Ipsum is bundled with WordPress 7.2; Suede and Ollie are installed from the official theme directory. Mētis, [Abra](https://github.com/adamtrabold/abra) and [Prequel](https://github.com/bgardner/prequel) are installed from their official GPL repositories at pinned development commits (see `playground/blueprint.json`). Update these pins deliberately and switch to a released package when available. These are demo resources, not plugin ZIP dependencies. The native smoke test checks all seven themes, switches through WordPress's own activation actions, and verifies theme-scoped draft isolation. Vert is not bundled until an official installable package is available. The existing opt-in README media run also captures four views for each installed theme (responsive canvas, tokens, button states/variations and native style guide). It generates a secondary Markdown gallery at `playground-build/readme/README.md`, linked from the main README, and publishes it alongside the media only after all captures succeed. After a successful main build, the smoke workflow regenerates just the gallery if the gallery spec changes or any required gallery screenshot is missing.
