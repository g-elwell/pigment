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
- [Interface design system](../DESIGN.md) · [Design review tooling](design/README.md) · [Storybook](https://g-elwell.github.io/pigment/) · [Review gallery](https://g-elwell.github.io/pigment/review/).
- [Published Playground smoke workflow](https://github.com/g-elwell/pigment/actions/workflows/playground-smoke.yml) validates the published demo automatically. To refresh the public README screenshots and walkthrough, select **Run workflow** on `main` and enable **Record and publish README screenshots and walkthrough**. Media is not regenerated on routine merges. Leave `build_ref` empty to capture the current published bundle. The interaction-state capture uses a disposable native draft with explicit demo colours and focus outlines; routine smoke tests retain the unmodified theme.

## Source attribution

Derived from the source snapshot supplied by its original contributor. Original upstream commit: `23807fd51cc1e49644ff1a0ab0d79f85a4e7dc9d`. The supplied archive has no upstream Git history.
