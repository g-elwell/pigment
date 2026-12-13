# Behavioural contracts

Generated from [the feature map](features.json) and tagged test declarations. Edit the source, not this file.

18 of 26 contracts have direct automated evidence; 8 have explicitly recorded gaps.

Linked means a test declaration exists, not that CI passed or that runtime coverage is exhaustive. Unit tests, PHP smoke tests, Storybook fixtures and native WordPress integration provide different levels of evidence.

## Design tokens

Feature: `design.tokens`

### TOKENS-001

Changing a preset preserves its slug rather than using an array index.

- [tests/document.test.cjs](../tests/document.test.cjs) — preset changes identify entries by slug, not array index (unit or PHP smoke)

### TOKENS-002

Editing a property preserves inherited siblings without copying them into the user layer.

- [tests/document.test.cjs](../tests/document.test.cjs) — structured field display retains inherited siblings without writing them (unit or PHP smoke)

### TOKENS-003

Theme and custom presets are prioritised; inherited defaults are disclosed separately, overrides retain source identity, and disabled native defaults are excluded from selectable presets.

- [tests/document.test.cjs](../tests/document.test.cjs) — theme presets retain source identity and disabled defaults are not selectable (unit or PHP smoke)
- [design/review.spec.mjs](../design/review.spec.mjs) — navigation and real token inspector prioritises theme presets (Storybook fixture)

## Global and block styles

Feature: `design.styles`

### STYLES-001

Changing or resetting an override preserves unrelated and unknown properties.

- [tests/document.test.cjs](../tests/document.test.cjs) — changes only the requested override, preserving unknown properties (unit or PHP smoke)
- [tests/document.test.cjs](../tests/document.test.cjs) — reset removes override and prunes empty paths (unit or PHP smoke)

### STYLES-002

Server-side style writes reject stale revisions and require an explicit saved draft.

**Gap:** no directly linked automated test.

### STYLES-003

Responsive scope selection preserves native style targets and native styles resolve and reset at configured viewport boundaries without changing published styles.

- [tests/selection.test.cjs](../tests/selection.test.cjs) — responsive Global Styles targets retain native viewport keys without admitting arbitrary at-rules (unit or PHP smoke)
- [playground/responsive.spec.mjs](../playground/responsive.spec.mjs) — WordPress 7.2 resolves responsive Global Styles at custom viewport boundaries (WordPress integration)

## Style isolation

Feature: `design.isolate`

### NAV-001

Expanding the Blocks catalogue renders registered WordPress-shaped icons and permits variation selection without a browser error.

- [design/review.spec.mjs](../design/review.spec.mjs) — block style catalogue renders registered icon descriptors and supports disclosure (Storybook fixture)

### NAV-002

Changing isolated style targets and interaction states does not modify saved frames.

- [design/review.spec.mjs](../design/review.spec.mjs) — isolate follows catalogue selection without changing saved frames (Storybook fixture)

### NAV-003

The Blocks catalogue and real registered icons operate in a native WordPress installation.

**Gap:** no directly linked automated test.

### NAV-004

Simulated states preserve native CSS specificity and cascade, affect only matching targets, update with styles and restore on clear.

- [design/review.spec.mjs](../design/review.spec.mjs) — native CSS state simulation preserves cascade and unrelated targets (Storybook fixture)

### NAV-005

Native theme interaction styles remain visible in element and block specimens, including inherited styles.

- [playground/homepage.spec.mjs](../playground/homepage.spec.mjs) — native WordPress specimens render inherited interaction styles (WordPress integration)

## Visual canvas

Feature: `canvas.frames`

### CANVAS-001

Queued canvas writes use the latest acknowledged revision and reject stale writes after an agent change.

- [tests/canvas-persistence.test.cjs](../tests/canvas-persistence.test.cjs) — queued browser writes use the latest acknowledged revision (unit or PHP smoke)
- [tests/canvas-persistence.test.cjs](../tests/canvas-persistence.test.cjs) — an agent change blocks queued and subsequent stale browser writes until reload (unit or PHP smoke)

### CANVAS-002

Zoom does not change a frame's viewport dimensions or its source and renderer choices.

- [tests/frames.test.cjs](../tests/frames.test.cjs) — frame source and renderer are independent and dimensions survive zoom (unit or PHP smoke)

### CANVAS-003

Saved frame arrangement survives reload and is isolated across users, designs and themes in native WordPress.

**Gap:** no directly linked automated test.

### CANVAS-004

Pinned preview state is private frame metadata, survives normalisation and duplication, and leaves markup and other frames unchanged.

- [tests/frames.test.cjs](../tests/frames.test.cjs) — pinned state survives serialisation and duplicates without mutating markup (unit or PHP smoke)
- [tests/php-smoke.php](../tests/php-smoke.php) — Preview state is isolated frame metadata and preserves markup (unit or PHP smoke)

### CANVAS-005

A missing canvas exposes curated native starter frames; existing saved or intentionally empty canvases retain their arrangement.

- [tests/frames.test.cjs](../tests/frames.test.cjs) — a missing canvas includes responsive pages, paired guides and focused starter specimens (unit or PHP smoke)
- [tests/frames.test.cjs](../tests/frames.test.cjs) — previously saved and empty canvases are not replaced by starter frames (unit or PHP smoke)
- [tests/php-smoke.php](../tests/php-smoke.php) — Server default matches browser responsive viewports, guides and starter specimens (unit or PHP smoke)

### CANVAS-006

Isolated responsive specimens use a representative viewport width based on native query bounds without resizing saved frames.

- [tests/frames.test.cjs](../tests/frames.test.cjs) — responsive specimens choose a viewport within native query bounds (unit or PHP smoke)

## Native content and compositions

Feature: `canvas.compositions`

### COMPOSE-001

Duplicating a frame and changing its content or renderer leaves the original unchanged.

- [tests/frames.test.cjs](../tests/frames.test.cjs) — duplicate content and renderer changes do not affect the original (unit or PHP smoke)

### COMPOSE-002

Editing a private composition never changes the original WordPress post, template or pattern.

**Gap:** no directly linked automated test.

## Draft and live designs

Feature: `design.lifecycle`

### DESIGN-001

Saving a draft leaves published Global Styles unchanged in native WordPress.

**Gap:** no directly linked automated test.

### DESIGN-002

Publishing checks the selected draft and current live revisions, rejects stale writes and survives plugin deactivation.

**Gap:** no directly linked automated test.

## Frontend browsing preview

Feature: `preview.site`

### PREVIEW-001

Signed draft preview sessions reject expiry, tampered draft IDs and other login sessions.

- [tests/php-smoke.php](../tests/php-smoke.php) — Other browser login session rejected (unit or PHP smoke)
- [tests/php-smoke.php](../tests/php-smoke.php) — Expired preview rejected (unit or PHP smoke)
- [tests/php-smoke.php](../tests/php-smoke.php) — Tampered draft ID rejected (unit or PHP smoke)

### PREVIEW-002

Draft preview styles do not leak into anonymous requests, other users or shared caches.

**Gap:** no directly linked automated test.

## Native style discovery

Feature: `agent.discovery`

### DISCOVERY-001

Declared null, false and missing style values remain distinguishable.

- [tests/php-smoke.php](../tests/php-smoke.php) — Declared null is not missing (unit or PHP smoke)
- [tests/php-smoke.php](../tests/php-smoke.php) — Declared false preserved (unit or PHP smoke)
- [tests/php-smoke.php](../tests/php-smoke.php) — Missing declaration distinguished (unit or PHP smoke)

## Contextual editor abilities

Feature: `agent.editor`

### EDITOR-001

Contextual abilities reject stale context, preserve the saved document and allow local changes to be undone without saving.

- [tests/editor-abilities.test.cjs](../tests/editor-abilities.test.cjs) — contextual abilities share editor state, preserve draft identity and reject stale context (unit or PHP smoke)

### EDITOR-002

The four client abilities register and operate through the native WordPress registry.

**Gap:** no directly linked automated test.
