# Design review

Run `pnpm install --frozen-lockfile` with Node 22, then `pnpm run design:dev` for Storybook at port 6006; open /review/ for the mobile-first gallery. The gallery discovers Storybook's story index automatically and uses design/public/manifest.json for intentional desktop/mobile viewport dimensions. Clicking a card opens a fixed-viewport interactive viewer with Fit and 100% zoom, plus a responsive preview link; it does not claim that the desktop editor itself is a mobile UI.

For a static build run `pnpm run design:build` then `pnpm run design:serve`. GitHub Pages publishes the validated main Storybook at https://g-elwell.github.io/pigment/ (gallery at /pigment/review/). The separate default-branch publisher consumes only successful main review artifacts. PRs run critical `@merge` tests in Chromium when design inputs change; no full catalogue or visual comparison runs in the PR gate. Relevant main pushes and manual dispatch run full Chromium/WebKit review, upload screenshots and publish the successful build. Failed review preserves the last deployed build. Use synthetic data only. Build provenance is at /pigment/build-info.json.

For the fast local merge gate, install Chromium with `pnpm exec playwright install chromium`, build Storybook, then run `pnpm run design:test --project=chromium --grep @merge`. Keep the tag for critical fixture-level engineering checks; add other tests to the full suite without tagging every story. For the complete screenshot review install both Chromium and WebKit with `pnpm exec playwright install chromium webkit`, then run `pnpm run design:test`. CI uploads the static build and screenshots under the design-review artifact. The manifest supplies capture dimensions. The tests cover real navigation, token inspector interaction and the mobile gallery. Visual regression comparisons activate when an approved baseline exists in design/baselines. Generate or update those only after review with `pnpm run design:approve` and commit the resulting PNGs. CI uses Linux Chromium; avoid mixing platform baselines.

Shared production components live in src/ui. The story layout uses the real shared shell pieces and real Inspector with synthetic theme data. The example canvas is intentionally a fixture; it does not run native BlockPreview, WordPress REST, publication or actual theme rendering. Disabled fixture actions never pretend to save or publish. Verify full integration separately in WordPress Playground or wp-env.

For exploratory design work, create distinct stories under an Explorations title, register viewport dimensions if necessary, capture variations, and request review before changing shared components. Prefer the WordPress design system skill and native public APIs, then project design rules; use external design critique skills as optional aids.

The preview compiles all first-party JSX (including the Storybook decorator) with the automatic React runtime. Chromium and WebKit smoke tests cover every indexed story; a working gallery shell alone is not a passing preview. Shared frame headers, frame settings, focus-first navigation and canvas toolbars are used in both production and review fixtures. Baselines are browser-specific under design/baselines/.

## Approved interface

See [DESIGN.md](../../DESIGN.md) for current design rules. Production and Storybook share components, tokens and native integration styles. The desktop redesign was promoted in [PR #112](https://github.com/g-elwell/pigment/pull/112); the approved shared document toolbar and mobile full-height sheet direction are described in [MOBILE.md](MOBILE.md).

## Component catalogue

Storybook is organised into Foundations, Primitives, Property fields, Compositions and Workspace. Each field has independent interactive examples using production components; use the Controls panel to adjust fixture values, source and panel width. Reference suites keep their existing story IDs for links and regression tests. The gallery groups stories using the manifest and supports search. Every indexed story must have a manifest entry and Chromium/WebKit screenshot coverage. The frame dialog is shared with the application; its content records and apply callback are synthetic. No public story writes to a real WordPress site.

## On-demand visual comparisons

Use `design/comparison.json` for relevant story IDs and manifest viewports. Build the base and candidate revisions separately, then run:

```sh
node design/compare.mjs /path/to/base/storybook-static /path/to/candidate/storybook-static design-comparison
```

The comparator requires Chromium and dependencies; set `PIGMENT_BASE_SHA` and `GITHUB_SHA` (the candidate revision) to record exact revisions. It writes an offline HTML index and before/after/changed-pixel PNGs, marking stories without base counterparts as new. No baselines are written. Comparisons are opt-in, not a CI or publication dependency. The former redesign branch and its [final comparison run](https://github.com/g-elwell/pigment/actions/runs/49752401858) are historical evidence subject to artifact retention.

For mobile work, follow the [mobile design brief](MOBILE.md) and capture actual editing states, not just the empty workspace.
