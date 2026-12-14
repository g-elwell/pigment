# Using Pigment

## Getting started

### Try it without installing anything

[**Launch the WordPress Playground demo**](https://playground.wordpress.net/?blueprint-url=https%3A%2F%2Fraw.githubusercontent.com%2Fg-elwell%2Fpigment%2Fplayground-build%2Fplayground.zip)

The WordPress 7.2 demo includes Twenty Twenty-Five (initially active), Ipsum, Suede, Ollie and pinned development versions of Mētis, Brian Gardner’s Prequel and Adam Trabold’s Abra. Use Pigment's back arrow to open **Appearance → Themes**, activate another installed block theme, then reopen **Appearance → Pigment**. Designs and personal canvases are scoped to the active theme. You can also install your own block theme through WordPress.

The demo opens Pigment in a disposable WordPress site with Twenty Twenty-Five and sample content. Nothing touches your own website.

1. Open the canvas to compare desktop, tablet and mobile views.
2. Select a design token or global style and inspect its controls.
3. Edit the published styles directly or create a draft for an alternative design.
4. Use Save as draft to keep edits without affecting the website. Save draft preserves further progress; Preview site opens the saved draft on the frontend. Publish explicitly to apply styles. Follow the preview/cache guidance below for real sites.

### Install on a test site

On a disposable WordPress 7.2+ installation with PHP 8.0+ and an active block theme, upload the supplied preview ZIP via Plugins → Add New → Upload Plugin. Activate it and open Appearance → Pigment. Use the canonical CI-built plugin ZIP and do not use it on production until the release checks pass.

### Upgrading from the earlier WPigma preview

The technical naming change introduces new plugin, REST, ability, browser-storage and canvas metadata identifiers. Existing installations must deactivate the previous plugin before installing Pigment. Published Global Styles and native style draft posts are unaffected; existing personal canvases and sidebar preferences are not automatically migrated. Update external integrations and cache bypass rules to use the new identifiers.

### Compare interaction states

Select a supported state in **Style scope** to preview it temporarily on the active frame. Use **Pin state to active frame** to keep it, or use **Add to canvas** on a specimen in Isolate to create a separate live preview. Select a pinned frame to change its preview state or clear the pin. Duplicate frames to compare states side by side. These are CSS simulations for matching blocks or elements within a frame, not scripted interactions or published style changes.

## Scope and limits

This is a development preview, not a production release. It does not yet guarantee full theme.json schema coverage, computed CSS inheritance, native rendering parity, instant front-end updates, native multi-frame rendering parity, full theme-file export, template editing, or comprehensive browser compatibility. Canvas is initially limited to 16 frames and 1 MB of persisted configuration, with 256 KB per front-end block fragment; dimensions can be changed in the frame settings dialog (not by dragging resize handles). The entity selector initially loads up to 100 published records per content type. The layout is personal, not shared or collaborative; concurrent edits in different browser tabs are last-write-wins. Canvas scroll offset is not persisted. Real multi-frame performance has not been profiled. Unsupported properties are preserved in draft JSON; native WordPress may normalise or discard them during publication. The raw JSON editor is a fallback, not full visual coverage.

The front-end preview is a privileged view of the real site. Configure any CDN, reverse proxy or advanced page cache to bypass logged-in requests, `pigment_preview` query requests and the `pigment_site_preview_*` cookie before PHP executes. Persistent full-site preview is disabled when an external object cache is active unless the operator explicitly defines `PIGMENT_ALLOW_PERSISTENT_PREVIEW_CACHE` as true after validating cache isolation. Full-site preview is frontend-only and does not change the native editor's published style state. WordPress cannot override a cache hit before PHP executes. A site's own JavaScript may still have side effects. Never treat the iframe as a security sandbox for untrusted themes or plugins. Same-origin admin and site cookies are required for front-end preview.

## Licence

[GPL v2 or later](../LICENSE.txt).
