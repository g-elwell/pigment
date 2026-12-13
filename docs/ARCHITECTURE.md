# Pigment architecture and delivery plan

## Product boundary

Pigment is a WordPress-native visual and programmatic design environment. It improves access to WordPress's existing styling system and fills genuine capability gaps. It is not a replacement Site Editor, CSS renderer, theme format or AI platform.

| Concern | Authority |
| --- | --- |
| Theme defaults and style variations | WordPress theme |
| Live and draft designs, user styles and revisions | WordPress Global Styles |
| Registered blocks, patterns, templates | WordPress |
| Preview state | Pigment, until native equivalents exist |
| Canvas layout and private compositions | Pigment using native block markup |

## Progressive theme design (product direction, not implemented scope)

See [the product hierarchy and low-setup principles](../PRODUCT.md). Use the hierarchy to organise discovery and starter previews, not as an alternative to native WordPress style resolution.

The current baseline includes responsive homepage frames, editor and frontend style books, a style target catalogue, isolated specimens and state pins. New canvases also offer focused typography, default and hover button, image and quote frames using the existing block source and state-pin contract. These are ordinary removable previews, not a new canvas type. Improve these first rather than introducing a separate design workflow. Initial canvas reads are non-persistent; saved arrangements, including empty canvases, must remain authoritative.

Suggested next increment:

1. Audit the existing style book, specimen coverage and source discovery against representative block themes. Identify missing high-value previews for typography, elements, content blocks and real layouts.
2. Improve the initial arrangement and provide optional curated starter frames using existing native source types and state pins. Keep core and custom targets discoverable beyond the curated selection. Respect the current frame limit and visible-preview mounting policy; do not assume a new multi-canvas or grouping model is required.
3. Reuse the same native discovery data for UI, agent capabilities and a possible structured external design brief. Distinguish registered targets, supported style properties, actual usage where known, and preview availability. A registered target does not imply every property or state is supported.

Preserve the existing design and personal canvas persistence boundaries. Generated previews must not create style overrides, alter source entities, overwrite saved arrangements or publish anything. Keep unsupported but editable style targets discoverable. Validate native rendering, first-use behaviour, saved-canvas preservation and theme isolation before advertising new capabilities. The exact default arrangement, grouping and export format are deliberately open until the existing experience has been evaluated.

## Design model

A Pigment design is a native `wp_global_styles` post, associated with the active theme through `wp_theme`. Its native post status is `draft` or `publish`; the interface presents these as Draft and Live. Each document is the complete editable user layer and has its own revision identifier. Creation inserts a native draft with the Global Styles JSON marker, and both draft and live writes use the native REST controller. Ordinary editor saves fork published edits into a new native draft or update the selected draft. Direct publication of edits to the live record requires explicit change review and its expected revision. Publish checks the selected draft and current live revisions, promotes the chosen post, demotes other published posts for the active theme and invalidates native caches. Publication does not copy or rewrite the style document. No custom post type, baseline, migration, lock or resolver is needed. A draft reset deletes a declaration, revealing inherited defaults. Reverting to the published value is a separate operation. Preserve unknown fields, and report any core normalisation on save. Distinguish declared origin data, resolved theme JSON and actual computed CSS; they answer different questions.

Persistent operations belong to shared PHP services. REST controllers and core abilities consume those services; browser-only abilities interact with WordPress data stores. Keep the Pigment namespace stable, but prefer native equivalents as they appear.

## First ability slice

- pigment/get-styles: read published or explicit draft user layer plus native resolved configuration; JSON strings preserve object/array shape.
- pigment/list-style-drafts: discover drafts for the active theme.
- pigment/create-style-draft: branch from the published user layer.
- pigment/update-styles: revision-checked batch set/reset on a saved draft, never live. Paths address object keys beneath settings or styles. Replace arrays as a whole. For set, valueJson is a JSON-encoded value. This initially validates the document envelope, not every native style property.

The existing REST save operation uses the same draft persistence service. These abilities use the native registration lifecycle and edit_theme_options permission; they are exposed via the native abilities REST API. They do not create an AI assistant or automatically expose tools to every integration. Publication is intentionally not an AI ability yet.

Example input for update-styles:

```json
{
  "draftId": 42,
  "expectedRevision": "<revision returned by get-styles>",
  "changes": [
    {"operation":"set","path":["styles","typography","fontSize"],"valueJson":"\"18px\""},
    {"operation":"reset","path":["styles","blocks","core/button","color"]}
  ]
}
```

## Full-site preview (next vertical slice)

Keep existing short-lived iframe previews independent. Add a distinct, explicitly started browser-scoped draft preview session and a toolbar indicator, draft switcher and exit action. Use a nonce-protected start/stop flow; validate user, session, theme, draft and capability per request. Resolve a saved draft fresh on navigation. Substitute the user layer using wp_theme_json_data_user before style resolution. Do not mutate the live record, permit anonymous access, or apply the override to administrative/REST writes. Exclude shared page, CDN and object-cache data; configure cache bypass before PHP, test persistent object caching and logged-out requests. Prefer frontend only initially; editor canvas integration follows after safe read/write boundaries are demonstrated. Expired or deleted draft returns to published styles. No rollout until isolation is tested.

## Delivery sequence

1. Restore and validate existing source/build. Native style discovery, shared draft services and server abilities.
2. Complete schema-aware style reads, declared-layer provenance, token editing and draft lifecycle; explicit native publish with conflict checks and tests. Current hash checks are optimistic, not a database compare-and-swap.
3. Full-site preview isolation and toolbar, then client-side integration.
4. Reusable compositions and frames referencing explicit styles and native blocks; expose persistent canvas operations and contextual client actions.
5. Agent evaluation cases: primary colour, body typography, global button styles, reset, stale conflict, draft-only redesign, mobile/desktop frames, preview isolation. Add integration tests for permissions, schema validation, published parity and deactivation.
6. Native import/export, pattern promotion, browser-computed style inspection and visual feedback where justified.

Avoid direct theme-file editing, competing design tokens, custom rendering, proprietary AI chat and duplicate core capabilities. Full-site previews and later slices remain planned until implemented and validated.

## Implemented increment: discovery and frontend browsing preview

The bootstrap and theme-context ability share the native runtime context service. Path provenance reports declarations from core, block, theme and selected user layer independently, and a native resolved result. Published comparison is not part of draft inheritance. Preset origin arrays and CSS cascade are not flattened or inferred.

Saved drafts can start a separate frontend preview via a nonce-protected browser navigation; the cookie is host-only, HttpOnly, SameSite=Lax, signed and bound to the site, theme, user and WordPress login session. It expires after one hour. Each eligible GET/HEAD request reloads the draft, clears native theme JSON caches and substitutes the user layer. Admin, REST, feed, iframe and write requests are excluded. The toolbar switches saved drafts and exits. The preview is not an editing sandbox; normal frontend interactions can have side effects. External object caching is fail-closed by default; only opt in after verifying nonpersistent theme_json groups and page-cache bypass. No guarantee is made for arbitrary third-party caches or plugins. The get-preview-url ability returns a browser navigation link, not a preview mutation. Editor preview and full runtime validation remain outstanding.

## Persistent canvas abilities

`pigment/get-canvas` reads the current authenticated user's canvas for an explicit saved draft. `pigment/update-canvas` applies an ordered batch of add-frame, update-frame, remove-frame or set-view operations against that canvas revision. Composition frames use the existing native block markup field. No additional composition store, native post/pattern writes or publishing are introduced. Reusable cross-draft composition entities remain a separate design decision; existing compositions can be copied through markup or native pattern references.

Both UI and abilities use the shared user-meta persistence service. The browser requests `GET /pigment/v1/canvas/{id}?snapshot=1` and sends `expectedRevision` on writes; old unversioned writes are rejected rather than overwriting changes made by an agent. The legacy GET shape is preserved. A conflict stops queued writes and uses the existing explicit reload/discard interaction. An open tab is not automatically refreshed by server-side changes. Existing user-meta writes use WordPress's previous-value condition; first creation is optimistic because user metadata has no unique database constraint. No database-wide atomicity is claimed. Composition markup from agents must pass native WordPress post sanitisation; the operation rejects unsafe content rather than silently rewriting it. URL frames require a public same-site URL and frontend renderer.

Example (after reading a canvas revision):

```json
{
  "draftId": 42,
  "expectedRevision": "<canvas revision>",
  "changes": [
    {"operation":"add-frame","frameId":"card-desktop","frame":{"source":"composition","name":"Card desktop","width":1200,"markup":"<!-- wp:paragraph --><p>Example</p><!-- /wp:paragraph -->"}},
    {"operation":"add-frame","frameId":"card-mobile","frame":{"source":"composition","name":"Card mobile","width":390,"x":1300,"markup":"<!-- wp:paragraph --><p>Example</p><!-- /wp:paragraph -->"}},
    {"operation":"set-view","view":{"mode":"canvas","active":"card-mobile"}}
  ]
}
```

Validation: deterministic frame operations, preservation, invalid frame rejection, missing-state reads and stale revision handling are smoke-tested. Live WordPress tests must cover permissions, native block rendering, current-user isolation, concurrent writes, queued browser saves, reload after conflict and ability schemas. The next client abilities should reuse pigment/selection and pigment/canvas stores, not introduce another selection model.

An initial canvas read is non-persistent. Draft canvas copying checks that the destination is still unsaved rather than replacing a concurrently created canvas. A stale read from before a copy cannot replace the copy's revision. Reload waits for queued writes to settle.

Browser persistence tests exercise the real save queue and reducer against a substituted REST transport: queued revision chaining, agent conflict blocking and explicit reload, and destination protection on copy. They do not replace live WordPress tests.

## Contextual browser abilities

The native WordPress 7.0+ JavaScript Abilities API is loaded as a core script module on the Pigment page. The existing WordPress Scripts bundle dynamically imports the registered module, without bundling a separate abilities registry or introducing a dependency lockfile change.

- `pigment/get-editor-context`: current draft ID (zero for an unsaved draft), dirty state, explicit native document JSON, current selection, canvas status and frame summaries.
- `pigment/select-editor-target`: select a loaded frame or design-system section through the existing selection store. Does not change active preview or pan the canvas.
- `pigment/edit-local-styles`: apply an explicit set/reset batch to unsaved user-layer styles with the existing immutable editor operations; one undo entry, no save or publish.
- `pigment/undo-editor-change`: use the editor's existing undo history.

Mutations require the draft ID and page-local `expectedContext` returned by the latest context read. They reject busy, changed or switched editor state. Tokens are not server revisions, authentication credentials or cross-page identifiers. Browser abilities do not directly invoke persistent server tools or synchronize externally modified drafts; server-side revision checks remain authoritative. Use the server abilities for saved canvas and composition operations. Current block selection is readable, but direct block-instance mutation, canvas scrolling and arbitrary block selection require a separate validated integration. No proprietary assistant or browser-to-server execution bridge is introduced.

Source: https://make.wordpress.org/core/2026/03/24/client-side-abilities-api-in-wordpress-7-0/

## Native lifecycle verification

The pre-release implementation uses native WordPress APIs and optimistic revision checks. Promotion precedes demotion, and success is returned only when core resolves the chosen post and exactly one published record remains for that theme. Multiple writes are not an atomic database operation; simultaneous publishers or a failed demotion can require a reload and recovery. No custom lock or REST interception is installed. Test the native Site Editor's stale-ID behaviour before considering any additional guard. Candidate Playground checks cover draft creation, target isolation, stale confirmation, promotion, direct live save, repromotion, and cancellation; review native REST permissions, caching, cross-theme isolation and deactivation before release. Existing pre-release pigment_design data is not migrated.

## Interaction state previews

Authoring remains limited to installed WordPress-supported element and block state paths. The shared browser adapter augments pseudo-class selectors in accessible stylesheets of individual preview documents and marks matching native block/element targets; it does not generate declarations, replay JavaScript interactions, modify source content or infer browser history. Inherited element styles apply to matching block controls. Scope is target type/variation within one frame (not an individually persisted block instance); cross-origin stylesheets, shadow DOM and scripted states are outside this initial contract.

An inspector state is a transient override on the active/selected frame. Explicit Pin or Add to canvas stores `previewState: { state: ":hover", target: ["elements", "button"] }` in the personal revision-checked canvas. Empty state means default; empty target removes the pin. Both REST and canvas abilities validate the structured path, not arbitrary CSS selectors. Frame duplication copies the pin; changing it leaves the original unchanged. Existing frames without the field normalise to default. Synthetic attributes never enter native block markup, native Global Styles, frontend site-preview sessions or published output.

Token presentation groups effective-slug rows by the last inherited source (theme, block or WordPress), or Custom for newly authored slugs. The editable document and slug identities are unchanged. The bootstrap schema exposes native preset default-availability setting paths from installed WordPress preset metadata; property selection and token specimens exclude disabled default-origin rows while the token inspector retains them for inspection. This is an editor availability rule, not an assertion that the corresponding CSS variable is absent from the frontend. Native rendering remains authoritative.

## Native responsive styles (WordPress 7.2)

Use `wp_get_viewport_media_queries()` on the native resolved settings, including unsaved draft overrides. Expose the full query map in bootstrap and candidate resolution; retain the bootstrap `breakpoints` keys for existing discovery consumers. The browser authors native `@mobile` and `@tablet` paths; Base means an unconditional declaration, not a desktop-only state. No separate responsive document, CSS generator or persisted viewport state. Browser previews remain actual viewport-sized native BlockPreview or frontend iframes. The block-editor state helpers are for block-instance attributes, not replacements for Global Styles document operations. Native CSS at custom breakpoint boundaries is tested independently of application rendering. See https://make.wordpress.org/core/2026/11/18/api-for-style-state-aware-block-styling-controls/.

## Shared implementation boundaries

The starter canvas is defined once in `inc/initial-canvas.json`; both PHP and JavaScript expand it using their existing frame defaults. Server validation remains independent of browser normalisation. Read-only draft discovery resolves native configuration without generating a stylesheet. WordPress 7.2 enforces the declared `edit_theme_options` capability for server abilities before the block-theme permission callback. All Playground scenarios share immutable candidate/published bundle setup and workspace discovery in `playground/workspace.mjs`.

Style target paths remain native arrays. The selection module provides their common decomposition and construction; the inspector and catalogue share registered and declared element/variation discovery rather than maintaining fallback lists. Existing authored variation slugs remain selectable even when not registered.
