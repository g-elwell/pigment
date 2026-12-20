# Pigment interface design system

Status: the approved Monochrome Precision desktop interface is integrated into main. The approved shared document-toolbar and full-height mobile-sheet direction supersedes the earlier two-row layout; rendered validation remains required. Screenshot baseline approval remains separate. See [brand reference](docs/design/PIGMENT.md).

## Direction

Pigment is a calm, canvas-first design environment inside WordPress. Monochrome Precision supersedes the earlier navy/ultramarine and glass-heavy explorations. Light inset navigation and inspector panels frame a quiet, unpatterned canvas. Use near-black primary actions, neutral navigation selections, restrained dividers and compact consistent controls. Restore the original ultramarine fluid-P mark, keeping the wordmark dark. Reserve blue for browser-like focus outlines and selected canvas artefacts. The existing brand mark has its own identity colour; ordinary chrome is monochrome, including switches, tabs, selections and disclosures. Figma and Framer inform editor ergonomics; Apple and Google inform precise geometry, material hierarchy and responsive interactions, not copied branding. Avoid ambient gradients, heavy bevels, excessive cards, decorative gloss and fake operating-system chrome. Restrained tonal gradients, optical edges and inset shadows are permitted to distinguish tactile controls, recessed fields and raised material.

### Visual foundations and material rules

| Role | Current implementation |
| --- | --- |
| Navigation | #FFFFFF |
| Inspector and header | #FFFFFF |
| Canvas | #F0F1F4 |
| Primary action | #17171B |
| Brand mark, focus and canvas selection | #3030E8 |
| Ordinary active control | #17171B |
| Active tool surface | #ECEBFF |
| Text | #101014 |
| Secondary text | #5B5F6B |
| Selected surface | #E7E7EB |
| Divider / control edge | #D8DBE3 / #858895 |
| Saved / preview indicator | #38764C, with explicit accessible meaning |

Use solid surfaces for navigation, property editing and previews. Use shallow elevation on selected segments and actionable buttons, with restrained 120ms transitions and a 1px press response only where motion is permitted. Floating canvas tools use a 16px outer radius, a nearly opaque white material, modest blur and soft elevation; no blur on editing panels or theme previews. Menus and dialogs use proportional radii. No ambient tint, glossy gradients, or ornamental motion; directional lighting is confined to actual control material. Validate materials and interactions on real shared components. Colour in authored themes is never altered by chrome. The palette is neutral by default, not greyscale; brand, selection, keyboard focus and semantic feedback have independent roles.

## Interface simplicity

- Use one contextual heading per editing panel at every viewport. Do not repeat the panel name inside its body or describe conventional interactions. Prefer visual grouping to explanatory section headings, while preserving accessible group names.
- Omit counts and persistent metadata unless they inform a decision. Reveal creation, provenance and advanced options on demand.
- Surface unsaved changes at the relevant item and ancestors; only offer change filtering where changes exist. Keep restoring saved values distinct from resetting inheritance.
- Reduce visible complexity rather than touch target size. Preserve accessible names, disclosure, focus, and meaningful scope warnings. Review narrow desktop and mobile layouts.

## Foundations

The authoritative interface tokens are in `src/ui/foundations.css`. These are **not** the theme's design tokens. Scope application chrome separately from native block previews and front-end documents. Use semantic CSS variables for chrome, not ad hoc hex values or edited-theme presets. Use the same panel material for navigation, inspector and header; scope only contextual navigation selection states. Portals use the same chrome tokens; theme previews retain their independent styling. The default canvas is unpatterned. The historical wallpaper asset is retained for reference but not applied to the workspace. Use native components directly when appropriate and extract Pigment-specific components only when they encode a repeated convention. Prefer simple composition over wrappers for every WordPress primitive. Keep the existing WP Scripts production pipeline and dependency extraction; Storybook is a separate development-only preview.

Use compact 32px desktop navigation/control targets where appropriate, 44px minimum for touch controls, readable labels, visible focus, explicit pressed/selected states and meaningful accessible names. Avoid colour as the sole status signal. Use the token scale for repeated spacing and radius. Keep canvas dimensions independent of zoom.

## Styling architecture

Follow the [component styling contract](docs/design/styling-architecture.md) for CSS Modules, ownership, token usage and lint limits. Migrate legacy styles incrementally without changing approved visuals or native preview content.

## Pigment contract

- Use the same single document toolbar on desktop and mobile. Sidebar visibility toggles are in the document menu's View options, not a separate control. Preserve adjustable sidebar widths, collapse/reopen behaviour and keyboard access. Keep Add frame beside the Frames heading. At 900px and below hide desktop toggles and keep the canvas mounted beneath one non-modal Layers or Inspector sheet, opening at full available height by default. The bottom workspace toolbar contains Layers, Canvas, Tokens and Inspect. Tokens opens the existing inspector sheet with the token selection; Inspect restores the previous non-token selection for the current design (Global if none exists). Both share the existing sheet and selection store; the floating canvas toolbar contains viewing controls, not frame creation. Add frame beside the Frames heading uses the existing frame dialog. Retain contextual creation in the empty canvas and Isolate specimens. Sheets have accessible close and resize controls, three snap heights, and reduced-motion support. Selecting on the canvas does not open the Inspector automatically.
- 13px interface text, 12px metadata, 14px headings and 16px dialog titles. Use self-hosted Inter Variable (SIL OFL 1.1), installed as a pinned Fontsource dependency and built locally with WP Scripts. Use the system sans-serif stack only as fallback. Use weight 400 for text and values, 500 for labels and section headings, 600 for significant headings and 700 only for the brand. Use sentence case, 1.25 tight and 1.5 normal leading, and no decorative letter spacing. Never apply these roles to edited theme content. Use tabular numerals for dimensions and zoom; align controls to a 4px spacing rhythm.
- Use near-black (#17171B) for primary actions, ultramarine (#3030E8) for visible focus and canvas selection, neutral selected surfaces for navigation, and a neutral tonal treatment for active tools. Use neutral hover, explicit labels for status and warning/danger only where meaningful. Input boundaries and text must retain contrast; touch targets at least 44px in the mobile workspace. Avoid decorative motion.
- Use the shared ChromeIcon backed by statically imported Lucide React icons (ISC), 16px default with a consistent 1.8 stroke; 20px only when a prominent action needs it. Native registered block icons retain their WordPress identity. Preserve the approved fluid-P brand mark; use a quiet unpatterned canvas. Do not draw generic icons by hand or substitute Unicode glyphs. Native WordPress components provide semantics, keyboard and focus behaviour. Portal styling must match the application. Never apply native control overrides to theme frame content.
- `src/ui/foundations.css` defines semantic values; colocated CSS Modules own component presentation and `src/ui/wordpress.css` owns scoped native integration. Storybook imports the same production styles. No alternate preview styling for the selected design language.

## Visual references

- [Figma UI3 design rationale](https://www.figma.com/blog/our-approach-to-designing-ui3/): hierarchy, contextual panels and canvas prominence.
- [WordPress design system](https://wordpress.org/design/): component conventions and accessibility.
- [WordPress components](https://developer.wordpress.org/block-editor/reference-guides/packages/packages-components/): supported native React primitives.
- [Impeccable](https://impeccable.style/): Use its Operate, polish and craft-floor guidance for refinement; the approved Pigment brief takes precedence.
- [WordPress agent skills](https://github.com/WordPress/agent-skills): consult the WP design system skill as applicable.

Capture and annotate specific external references under docs/design/references before copying a pattern. Record what to adopt and what to avoid. Do not reproduce third-party branding.

## Workflow

1. Read this guide and discover production components and stories.
2. Reuse or extend a shared component/pattern. Add a story using that real implementation; use synthetic fixture data only.
3. Render relevant desktop/mobile states and inspect screenshots before declaring the work complete. Validate selection, keyboard focus, error/disabled/empty states as applicable.
4. Record comparison screenshots and the preview URL in the PR. Keep experimental variants separate from production until approved.
5. Approve screenshot baselines explicitly; never regenerate snapshots to conceal a regression. Baselines should be produced on the same browser/OS as CI.
6. Test functional changes in actual WordPress as well. A fixture layout is not evidence of native rendering parity.

See [review tooling](docs/design/README.md).

### Navigation and properties

Use the shared LayerRow and FrameSection for hierarchical navigation. Disclosure and selection are distinct native buttons; icons and indentation communicate hierarchy without decorative colour. PropertyRow separates the readable property label and relevant source indication from the value. Retain inherited/unset text; the reset action and accessible source control identify local overrides. Reset is a labelled contextual action; complex JSON editing is progressively disclosed. Colour controls use the shared ColourField to display a literal or a resolved palette swatch, with an explicit missing-token state. Maintain keyboard and touch accessibility.

On mobile, scalar properties display their current literal or linked token in a compact value trigger, with a native contextual dialog for richer preset/custom editing. Use the existing ValueField inside the dialog; selecting a preset or explicitly applying a validated custom value closes it, and cancelling stages no document change. Simple constrained selects and switches remain inline; keep visual alignment/position and structured fields usable without forcing them into narrow columns. Preserve the desktop treatment, source, reset and restore. Missing references remain identifiable rather than being replaced with a fallback value.

### Control state contract

Pigment owns button foreground and background pairs for default, hover, active, selected, disabled and keyboard focus states. Native WordPress button styles must not leak uncontrolled colours into chrome. The primary action is near-black (#17171B) with white text; brand, focus, canvas selection and neutral interaction have independent tokens. Navigation selections and active tools remain neutral. Use muted green only for actual saved-draft and full-site preview indicators, with textual/accessible meaning; never mark the active canvas preview separately in the layer list. Active preview and selected style target are independent. No highlighted left edges on buttons. Keep focus distinct from selection. Frame headers identify the preview through a title-triggered content selector, expose a compact renderer control only for sources supporting both renderers, and retain the frame settings action. Dimensions belong in frame settings rather than the header. The renderer selector and shared frame settings use the same two persistent labels and sliding selection indicator, with reduced-motion support. Start in Focus on entry on all viewport sizes, preserving the saved frames and active frame. Use Previous/Next controls in the floating toolbar to cycle frames; omit the canvas footer. Canvas mode remains explicit. Selecting a frame or block in Layers never changes the open panel. Keep app header, frame header and navigation content inset from edges; do not inject padding or colours into the actual theme preview.

### Colour selection

All Pigment editable solid-colour fields use `ColourField`, a controlled component in `src/ui`. Use native WordPress ColorPicker for the custom picker; the token list is keyed by slug, not colour value. A token selection emits `var:preset|color|slug` and a custom selection emits a literal CSS colour after explicit Apply. Opening the picker or switching modes does not create an override. A missing reference remains intact until the user makes a selection. The parent PropertyRow owns inheritance and reset; the field is not a second source of truth. Use inline literal-only mode for palette and duotone definitions, where references could be circular or unsupported. Do not change WordPress's native block editor controls, or treat gradients and composite CSS values as solid colours. Desktop uses a popover; mobile uses a native modal.

### Shared property fields

See [native property field audit](docs/design/field-audit.md). Resolve editor choice by mode and property path, never by null schema marker. Use native preset metadata and preserve slug references. Prefer closed choices where possible; custom CSS is explicit, validated and applied deliberately. Radius and spacing support uniform and individual values. Unknown or composite native shapes remain available through advanced JSON. Do not create overrides while opening, previewing or switching editor modes.

Preset selection is conditional on actual applicable theme tokens. Never fabricate convenience presets or show an empty token tab. When tokens are absent, expose the appropriate custom control directly. Fixed CSS keyword choices are not presets and remain available.

Numeric fields use a numeric input and unit selector by default; preserve existing expressions in an explicit CSS mode. Visual keyword controls complement native choices. Media selection must reuse the WordPress media library, with an explicit Apply step. Shadow layer manipulation is local until Apply; opening a visual editor must not discard an existing value.

### WordPress component-first controls

See [component-suite audit](docs/design/component-suite-audit.md). Use native WordPress controls as the interaction foundation, styled with Pigment chrome tokens. Adapters preserve the domain value contract; do not mechanically replace slug-aware or partial-override fields with lossy native value interfaces. Search and large entity selections use native SearchControl and ComboboxControl. Scope styling to app chrome and its portals.


## Document toolbar

Desktop and mobile share one treatment: the Pigment mark, theme name above design name, explicit Live/Draft state and unsaved indicator, and one document-menu chevron. Omit the brand wordmark, separate back button, split Save button and overflow. Keep identity readable and truncate long names only as needed. Save as draft preserves edited live styles; Save draft edits a draft. Use the quiet secondary button recipe at all times. Publication is never the default action.

The document menu has a contained review/preview/publish group without a visible heading or repeated document identity. Highlight Publish only when eligible; preserve the existing review, revision and confirmation safeguards. A dirty or unsaved draft must be saved before promotion. The design switcher groups native theme defaults and style variations separately from saved live and draft designs. Theme styles open an unsaved editor and become stored drafts only when saved. Secondary subviews expose design switching, naming, duplication/deletion, history, JSON/export and desktop View options; create a draft and Exit to WordPress from the root. Use accessible group names and meaningful focus transitions instead of explanatory labels.

### Inspector navigation and disclosure

Canvas hits use semantic block identity (a WordPress Button remains a Button block even when rendered as an anchor), while inline links select elements. The block-only breadcrumb selects exact marked ancestor instances, including repeated block types; it never represents an element as a block. A single explicit style target control describes the site-wide scope and offers contextual block/element alternatives. Viewport and interaction state controls are directly accessible when relevant, independently of canvas preview dimensions. Keep declared variations accessible without exposing arbitrary scope and element permutations in the inspector. Native style paths and reset/inheritance remain authoritative.


Overview, Tokens and Global sit above Frames without a visible design-system heading; retain the accessible navigation label. The Frames heading has no count and uses an icon-only, accessibly labelled plus action. Use consistent simple stroke icons, including a hash-style frame glyph. Global and selected blocks use the same Styles/Settings controls; elements without settings expose styles only. Preserve native scope and preset semantics. Frame and nested layer trees and inspector sections start collapsed. Token groups show theme/custom presets and initially collapse inherited defaults. Keep disclosure state in the editor session; selecting a frame or block never expands its ancestors, and searching properties temporarily reveals matching groups. A collapsed ancestor containing a selected element uses the same neutral highlight with an accessible description. Use semantic nested lists and independently named disclosure buttons linked to their controlled lists; leaves have no disclosure button. Keep token management as a separate inspector, not a third global tab.

## Visual refinement contract

- Use right-aligned, wrapping dialog actions with consistent spacing and 44px mobile targets. Preserve explicit cancellation and publication confirmation. Keep review section headings at the semantic heading size.
- Consume the semantic typography, spacing, control size, radius and icon tokens in application chrome. Use 4/8/12/16/24/32px spacing and 2px only for small optical adjustments. Compact controls are 28px, standard controls 32px, disclosure rows 36px, dialog inputs 40px and touch controls at least 44px. Preserve native compound-control geometry when compacting would clip its contents.
- Keep native WordPress controls, ARIA semantics, keyboard interactions and the existing editor adapter boundaries. Selected renderer segments use a quiet surface and subtle elevation, separate from the visible keyboard focus ring.
- Inspect existing interface stories and screenshots before and after changes. No new visual baseline is approved implicitly. No theme preset or native document change is part of this refinement; the default application canvas is intentionally unpatterned.

### Isolate and style target navigation

Elements and Blocks expose frame-independent native style targets in the existing left sidebar, collapsed by default with search and an overrides filter. Canvas and Focus preserve their current frame behaviour; Isolate is a transient third mode that follows style selection without changing saved frames. Native block previews use the same resolved draft CSS and editor settings. Specimens compare heading levels, token values, registered variations and supported interaction states. Simulated states are preview-only; browser-computed state parity is a separate validation gate. Adding a specimen creates an ordinary native block composition only on explicit confirmation. Start in Focus on all devices. Selecting catalogue entries does not change the open mobile panel.

### Unsaved changes

Modification is independent of selection and property source. Use a compact amber
indicator on changed properties and their containing navigation groups. Reset
removes a declared override; Restore saved value restores the saved declaration.
Review compares the selected design's saved and editable user layers, not
resolved CSS. Draft saves remain direct; live saves require a review. Canvas
persistence is separate. Keep change indicators accessible by name and preserve
manual disclosure state when changing filters.

Review uses grouped native declaration paths and shared before/after values for
unsaved edits and draft publication. Display literal colour swatches and named
preset references without resolving them to CSS or losing their stored identity.
Publication comparisons are read-only and use the saved draft and the current
published record; the existing revision checks remain authoritative.

### Entry and style lifecycle

Communicate through hierarchy, terminology, specimens and available actions, not instructional panels. Group navigation from foundations to components without numbering, completion indicators or required order. Use the default inspector for a compact visual overview of actual available tokens. Individual specimens open the same token definition editor as Tokens; section headings navigate to expanded token groups. Overview is an explicit left navigation item using the existing canvas selection, and its title appears only in the mobile sheet. Keep the canvas visible. Reserve explanatory copy for consequential actions and disclose help contextually. Use Published styles for the native default live name, Save as draft for preserving live edits, Save draft for existing drafts and Publish for explicit live changes. Keep user-assigned names and the existing native draft promotion mechanism.

## Current workspace and visual review

The desktop workspace uses a distinct document/context header, inset 12px panels and 8px gutters, centred Focus composition, quiet inspector hierarchy, compact segmented controls and an elevated floating tool palette. Preserve panel resizing/collapse, native editing semantics and real preview dimensions.

Use real component stories and captured browser evidence for significant UI changes. Normal pull requests retain the fast build/review checks. Full design review runs on main after relevant changes. For targeted before/after evidence, build two revisions and run the local comparator with the relevant story IDs. Do not implicitly approve baselines. Actual WordPress validation remains separate.

### Signature component material

The approved shared control recipes are: raised 9px charcoal primary actions with directional light and restrained rim, pale secondary actions with a fine visible edge, recessed 8px fields with one continuous numeric/unit surface, 42×24px native switches with a white 18px thumb, inset segmented tracks with raised light selection and dark neutral text, and 16px elevated overlays. Use these recipes through shared production components and native integration rather than individual decorative overrides. Preserve the native WP 6.9 toggle input, accessible labels, disabled/keyboard states, unit choice and Apply semantics. Animate the inspector selector and thumb with a restrained 200ms easing curve, only when reduced motion is not requested. Dark primary text surfaces retain white foreground; destructive and disabled actions remain flat semantic treatments. The edited website and actual colour swatches must never receive these gradients. Do not use shadows as the sole focus indicator. Keep 44px touch targets and inspect the real desktop/mobile workspace and native controls after integration. Use these recipes consistently, with viewport-specific composition rather than a separate visual system.

### Inspector craftsmanship

Keep the current workspace architecture and signature button material. Inspector section labels use meaningful, muted 16px glyphs and clear text; expanded headings gain a quiet surface and stronger typography. Native disclosure and keyboard behaviour remain intact. Recessed editable fields use a dedicated contrast-preserving edge, explicit disabled treatment, one continuous composite input surface, and aligned units. The compact property grid gives values more space; preserve explicit source, reset and restore semantics, with a subtle inherited label and interactive source links. A reset action communicates a local override; omit the redundant visible Override capsule. Retain accessible provenance for overridden values. Samples are distinct from editable fields and carry restrained boundaries. Review real expanded desktop properties alongside mobile, typography, search and token picker stories. See [professional reference notes](docs/design/references/inspector-craft.md).

### Unified workspace and disclosure system

All three workspace surfaces (header, navigation, inspector) share the white panel material, 12px panel radius, 8px workspace inset and subtle panel edge/shadow. The canvas remains neutral and independent. Use the same compact single-row document toolbar at all widths. Mobile sheets open at full available height and retain smaller snap stops. Use side-by-side simple property rows where space permits, preserving full-width complex/modified fields and touch targets.

All product accordion UI uses the single `Disclosure` component in `src/ui/disclosure.jsx`. Its section variant changes size and inset, not markup, state or behaviour. Use a native button with aria-expanded/aria-controls, a neutral connected header/body, and a Lucide chevron scoped to its own expanded state. Outer sections have a small consistent inset; nested sections use the same surface with lighter typography. No separate accordion implementations, direct PanelBody or bare details/summary in product components. Group style sections into Essentials, Layout and effects, and Advanced. Keep manual expansion and search/change reveal behaviour; no extra nested cards for each field. Review density and mobile header height in actual screenshots before further changes.

Inspector refinements: compact header padding follows the navigation rhythm. Token previews use border-box sizing and shared interactive tiles in both overview and Tokens. Contextual provenance overlays have an explicit viewport-bounded readable width. Keep the native colour picker and its alpha/format controls; reduce saturation area and align inputs without changing colour or Apply semantics.

### Shared control geometry

Distinguish actions, mutually exclusive selections and navigation. Native action buttons share a 10px radius: charcoal raised primary, quiet neutral secondary, and borderless tertiary at rest. Reuse `Segments` for canvas mode, viewport presets, inspector view, renderer and other exclusive selections. A single recessed 12px track contains a 10px selected surface with a 2px inset; custom viewport widths may have no selected preset. Keep native accessible labels, selection state, keyboard focus and reduced-motion support. Use 16px containers and 20px overlays. For nested rounded surfaces, the outer radius equals the inner radius plus the effective inset, including any outer border. Toolbars own layout, not individual button material. Preserve blue keyboard focus and canvas selection separately from monochrome interaction.

### Canvas selection treatment

For a selected frame, use a single blue outline around the preview viewport with equal, responsive corner radii. Keep the frame header neutral, including its title and renderer controls. Inner block and element selection retains the blue outline and attached title tag, with a square upper-left outline corner and square lower tag corners at their join. Both use a radius of 1% of the displayed frame width, clamped between 2px and 8px. Canvas instance identity and the native styling target are related but distinct; keep selection chrome independent of preview scaling and authored theme styles.

### Settings fields

Use PropertyRow for a setting and FieldStack for its related controls. Inputs own internal padding, rows align labels and actions, groups space rows, forms separate groups and panels provide the outer inset. Keep switches on the trailing edge with Reset immediately before them. Align short numbers and choices in a shared column on desktop. Stack long text, choices with long translations and compound editors. At 900px and below stack scalar controls regardless of edit state.

Place the unsaved change action at the leading edge of the heading. It restores the saved value. Reset removes the override. Keep the source action in the keyboard order and reveal it on row hover or focus on fine pointers. Keep it visible by default on touch screens. A compound setting owns one set of actions for its whole value.
