# Theme source compatibility

Pigment must be a lossless editor for native theme.json and native style variation files. This is a separate target from site-level Global Styles. The source document is authoritative; resolved configuration is read-only. No implicit filesystem writes or publishing to user Global Styles.

## Delivery

1. Source boundary: retain original bytes, parse an object with a positive integer version and optional settings/styles objects, enforce size/depth limits. Unchanged exports are identical. This is envelope validation only, not schema compliance or safe rendering.
2. Add revision-checked document mutations and explicit target persistence, preserving unknown keys, arrays, explicit false/zero/null and absent values. Handle duplicate keys and numeric precision before enabling structured edits; do not silently normalise ambiguous source.
3. Load active theme source and uploaded files, provide explicit theme-layer preview with native WordPress resolution. Keep parent and child sources distinct; exclude user overrides by default, with an optional current-site context. Validate rendering safety separately.
4. Reuse existing controls, add source editing and diff review, and provide release-specific schema diagnostics. Never silently upgrade a schema. Preserve references to theme assets and report unresolved dependencies.
5. Support partial native style variations, and expose shared services through native abilities with explicit targets and permissions.

## Required verification

- Unchanged round trips are byte-identical; edited round trips change only intended declarations.
- Test representative unmodified real themes across supported WordPress releases, including custom templates, font faces, responsive styles, custom blocks, child themes and variations.
- Validate against a pinned release schema, with diagnostics for unsupported fields. Preserve unknown and future fields without claiming they render.
- Compare native generated CSS and browser-computed styles on clean WordPress, install exported source without Pigment, and prove preview isolation.
- Maintain a coverage inventory for visual, generic and source-only editing.

The initial source boundary is not yet exposed in REST, abilities or UI. It performs no filesystem or database writes and must not be used as a rendering safety validator. Real-theme fixtures and native runtime tests remain outstanding.

## Source transfer API

Authenticated editors with edit_theme_options on a block theme may GET /pigment/v1/theme-source to read the active stylesheet directory's exact theme.json. A missing child theme file is reported rather than silently substituting its parent. POST the same route with a source string to validate an import, or POST /theme-source/replace with source, expectedRevision and replacement strings to validate a complete explicit source edit. Responses contain source, revision and version. Download the source string verbatim; do not reserialise a decoded object. All operations are stateless and read-only with respect to WordPress storage. The revision verifies the supplied source, not a saved draft or filesystem concurrency. Structured edits, UI and safe native rendering are still outstanding.
