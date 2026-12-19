# Native theme import and export

Pigment edits native Global Styles. Theme development and style variation authoring use the same visual editor, canvas, undo and draft lifecycle. No separate source editor or persistent theme document type is needed.

## Theme development workflow

1. Activate the theme being developed and open Pigment. Choose a theme style through Document menu → Switch design, or create a draft from theme defaults, published styles or a compatible theme.json file.
2. Edit the draft using the visual workspace. Export theme.json from the document menu; unsaved declarations can be exported.
3. Review the downloaded JSON in the theme repository and install it alongside the original theme files.
4. To stop applying the same overrides from the database, create or reset a draft to theme defaults, verify the site and explicitly publish the empty user layer if desired. Other drafts are preserved.

Export is read-only. It never writes files, changes the active theme, publishes styles or automatically clears database overrides.

## Style variations

The Switch design menu groups theme defaults and native variations separately from saved designs. Selecting a theme style loads its declarations into the existing unsaved editor without writing to WordPress. Edits can be saved as a new draft; switching away from unsaved edits requires confirmation. Export style variation produces a named styles/<slug>.json containing the selected user declarations rather than inherited defaults or theme metadata. Importing a named variation validates it and opens an unsaved design. Save and publish remain explicit. Block- and template-scoped partial variations are not whole-theme design documents.

## Native compatibility

- Full theme transfer uses core WP_Theme_JSON merging and flattened presets. Export applies the native merge delta to the original source so unrelated declarations and metadata are retained. Core and block defaults, theme supports and runtime filter contributions are not copied into the file.
- WordPress-supported older schema files are migrated through the core schema adapter. Edited exports use the current schema; an unedited export retains original bytes. The migration updates an existing schema URI to the current trunk schema reference. Future schemas fail closed. User-layer workspace documents still use the current schema.
- Child theme files are supported when the active child has a readable theme.json. The declared parent participates in native resolution, but unchanged inherited values are not copied into the child. The exported child is checked by re-merging with the same parent. Keep the same parent theme and version. A child without its own readable file requires creating that file separately.
- Full import is a compatible edit of the active theme source, not arbitrary theme replacement. After native migration, the imported settings, styles and metadata must round-trip through export without declaration loss. Changes to unrelated metadata, missing inherited declarations or nonrepresentable native resolution are rejected.
- Theme-relative font and image references are preserved. An exported JSON file is not a theme ZIP or an asset bundle: keep referenced files and the parent theme. Absolute URLs and site-local paths remain references, not copied files; the editor and abilities return portability warnings. Review custom CSS, external dependencies and plugin-provided blocks or runtime filters separately. Asset warnings are heuristic, not an exhaustive dependency scan.

Core references: https://developer.wordpress.org/reference/functions/wp_generate_block_templates_export_file/, https://developer.wordpress.org/reference/classes/wp_theme_json_schema/migrate/, https://developer.wordpress.org/reference/classes/wp_theme_json_resolver/get_theme_data/. Create Block Theme is a reference for future portable asset packaging, not a required dependency: https://github.com/WordPress/create-block-theme.

## Native abilities

- pigment/list-style-variations: native variation candidates with flattened presets.
- pigment/import-theme and pigment/import-style-variation: validate source into unsaved user declarations.
- pigment/export-theme and pigment/export-style-variation: read-only JSON exports with asset dependency warnings.
- pigment/create-style-draft: explicit draft creation, optionally from imported declarations.
- pigment/get-styles and pigment/update-styles: read and revision-checked editing of saved drafts.

These use the same domain services as the editor. Import and export never persist or publish.

## Verification boundary

The WordPress Playground suite covers variation and full-theme declaration round trips, preview rendering and undoable reset, isolation of live styles, standalone installation and viewport-boundary computed CSS comparisons, and a legacy child-theme fixture with native variation preset discovery and asset references. The standalone tests install the exported bytes into disposable WordPress instances and render without Pigment or user overrides; fixture changes are confined to tests. Required CI must pass before claims of runtime verification. Coverage is representative, not exhaustive across every theme, custom block, runtime filter or asset configuration.
