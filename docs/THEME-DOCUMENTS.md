# Native theme import and export

Pigment edits native Global Styles. Theme development and style variation authoring use the same visual editor, canvas, undo and draft lifecycle. Do not introduce a separate source editor or persistent theme document type.

## Export

- Full theme: start from the original declared theme.json, merge the selected design's settings and styles using WordPress semantics, retain metadata and untouched source fields. Exclude inherited core/block defaults and runtime-only filter contributions. Respect child theme inheritance and theme-relative asset references.
- Variation: export the selected user declarations as a native styles/<slug>.json with title and version, without inherited defaults or unrelated theme metadata.
- Allow unsaved, draft and live designs. Export is read-only; no publishing, file writes or clearing database overrides.

Core precedent: wp_generate_block_templates_export_file() merges theme data (without theme supports) and user data, then calls WP_Theme_JSON::get_data() to flatten preset origins. See https://developer.wordpress.org/reference/functions/wp_generate_block_templates_export_file/. Reuse native merging through an isolated adapter, using the selected design rather than implicitly reading live user data. Do not blindly export resolver output: compare with declared source for metadata, unknown fields, parent inheritance, filtered data and asset portability.

Create Block Theme is a reference for portable assets and theme promotion, not a required dependency: https://github.com/WordPress/create-block-theme. Inspect its implementation before extending file/asset operations.

## Import

Retain the existing source envelope validator and bounded active theme source reader. Import variations into an explicit native draft, with validation and no automatic publishing. Full theme imports must populate the same visual editor while respecting the imported baseline and avoiding active-theme declaration leakage; preserve source metadata for export. Decide the smallest native-compatible representation after testing resolution; no separate persistence model by default.

## Verification

Test real themes and variations, preset replacement and references, unknown metadata, explicit false/zero/null, sparse documents, child themes, responsive styles and schema versions. Validate target release compatibility and safe rendering separately from envelope checks. Compare generated CSS and computed styles with exports installed on clean WordPress without Pigment. Prove export and import do not mutate live styles. Report nonportable assets and unsupported data explicitly.

## Current state

The source reader and import envelope validation endpoints are retained. The standalone source editor and stateless replacement workflow are superseded. Full theme and style variation export, native variation discovery and design starting points are implemented. Full theme export currently requires a standalone current-schema theme. Named current-schema global variation files can be imported through Create draft without persisting or publishing. Reset to theme defaults is an undoable editor operation; save and publish an empty draft to reset live styles with existing publication safeguards. Full theme import supports compatible current-schema standalone active themes: derive candidate user overrides and require exact declaration equivalence through native export, including metadata and object/list shape. Reject incompatible baselines and unsupported metadata changes. This is declaration verification, not computed-style equivalence. Release validation, asset portability and runtime rendering parity remain outstanding.

## Design starting points and reset

Create drafts from empty user declarations (theme defaults), current published declarations, or native theme variations discovered through core. Starting points remain unsaved until explicitly saved. Do not create database records simply to browse variations. Reset the current design through undoable replacement with an empty user document; publishing that empty draft restores theme inheritance without deleting other designs. Export never resets the database automatically. Full theme promotion is a separate future operation requiring verification of the updated filesystem source.
