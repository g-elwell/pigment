# Release validation

Pigment remains a development preview. Successful integration and Playground tests are not a production-readiness claim.

## Automated evidence

The canonical pipeline uses frozen pnpm installs, WordPress Scripts production builds and dependency extraction, PHP smoke/syntax checks, Node unit tests, JS/CSS/PHP lint and the packaged plugin ZIP. Runtime-affecting PRs verify candidate acceptance in native WordPress 7.2 Playground. UI PRs run critical Chromium Storybook checks; relevant main pushes run the full Chromium/WebKit catalogue and publish only a successful validated static build. Published Playground smoke exercises the actual published bundle independently. See [acceptance testing](ACCEPTANCE.md) and [development guide](DEVELOPMENT.md).

The approved redesign release [PR #112](https://github.com/g-elwell/pigment/pull/112) passed candidate build and native acceptance, main production build, full cross-browser review and published Playground validation. This supersedes the historical offline/transpilation-only evidence. Current runs, not this document, establish the status of any new revision.

The native acceptance suite covers the homepage editing journey, draft lifecycle, stale publication and cancellation, canvas persistence, native responsive resolution, reset, theme isolation and server ability operations/denials described in ACCEPTANCE.md. Fixture tests do not establish native rendering or full production compatibility. No automatic screenshot baseline approval occurs.

## Remaining production release gates

- Exercise a complete theme-building and existing-theme refinement workflow. Compare native editor and front-end results, preserve untouched declarations, reset semantics, custom block and variation support, fonts and dynamic content.
- Verify draft/live revision conflicts, publication surviving deactivation, native revisions, concurrent edits and failure recovery. Optimistic revision checks are not atomic against every external writer.
- Validate full-site preview start/stop/switch, expiry, two users/sessions, anonymous access, logout, theme switching, stale/deleted drafts, cache isolation and privileged access. Test real page-cache/CDN bypass and external object-cache behaviour. Verify restricted-role permissions, sanitisation and no unpublished style leakage.
- Exercise private compositions and original-content integrity; native client ability registration/execution, permissions, stale editor context, and a real AI client using discovery and draft operations.
- Profile realistic canvases with 1, 4, 8 and 16 frames, custom/dynamic blocks, native rendering, viewport dimensions, off-screen suspension, queued writes and conflicts. Verify browser accessibility, touch usability, supported runtime/PHP versions, multisite and applicable cross-origin constraints.
- Review mobile density at representative widths in actual WordPress; complete the [mobile design brief](design/MOBILE.md) and capture the refreshed public README media before the next public-facing milestone.

Record evidence against each gap before marking it complete. Keep deterministic acceptance coverage small and meaningful; do not add every exploratory scenario to the merge gate. Keep user-facing maturity in the feature map aligned with verified release status. See [product maturity plan](ROADMAP.md).
