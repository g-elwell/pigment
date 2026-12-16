# Pigment interface design system

Status: Monochrome Precision (Direction A) is the approved application visual direction. Pigment remains the product identity. Rendered visual validation and individual regression baseline approval remain separate gates. See [brand reference](docs/design/PIGMENT.md).

## Direction

Pigment is a calm, canvas-first design environment inside WordPress. Monochrome Precision supersedes the earlier navy/ultramarine and glass-heavy explorations. Light inset navigation and inspector panels frame a quiet, unpatterned canvas. Use near-black primary actions, neutral navigation selections, restrained dividers and compact consistent controls. Restore the original ultramarine fluid-P mark, keeping the wordmark dark. Reserve ultramarine for meaningful focus, selected canvas artefacts and active segmented/toggle controls, not broad surfaces. Figma and Framer inform editor ergonomics; Apple and Google inform precise geometry, material hierarchy and responsive interactions, not copied branding. Avoid ambient gradients, heavy bevels, excessive cards, decorative gloss and fake operating-system chrome. Restrained tonal gradients, optical edges and inset shadows are permitted to distinguish tactile controls, recessed fields and raised material.

### Visual foundations and material rules

| Role | Initial implementation |
| --- | --- |
| Navigation | #FFFFFF |
| Inspector and header | #FFFFFF |
| Canvas | #F0F1F4 |
| Primary action | #17171B |
| Brand and interaction | #3030E8 |
| Active tool surface | #ECEBFF |
| Text | #101014 |
| Secondary text | #5B5F6B |
| Selected surface | #E7E7EB |
| Divider / control edge | #D8DBE3 / #858895 |
| Saved / preview indicator | #38764C, with explicit accessible meaning |

Use solid surfaces for navigation, property editing and previews. Use shallow elevation on selected segments and actionable buttons, with restrained 120ms transitions and a 1px press response only where motion is permitted. Floating canvas tools use a 16px outer radius, a nearly opaque white material, modest blur and soft elevation; no blur on editing panels or theme previews. Menus and dialogs use proportional radii. No ambient tint, glossy gradients, or ornamental motion; directional lighting is confined to actual control material. Validate materials and interactions on real shared components. Colour in authored themes is never altered by chrome. The palette is neutral by default, not greyscale; brand, selection, keyboard focus and semantic feedback have independent roles.

## Interface simplicity

- Use one contextual heading per editing panel at every viewport. Do not repeat the panel name inside its body or describe conventional interactions.
- Omit counts and persistent metadata unless they inform a decision. Reveal creation, provenance and advanced options on demand.
- Surface unsaved changes at the relevant item and ancestors; only offer change filtering where changes exist. Keep restoring saved values distinct from resetting inheritance.
- Reduce visible complexity rather than touch target size. Preserve accessible names, disclosure, focus, and meaningful scope warnings. Review narrow desktop and mobile layouts.

## Foundations

The authoritative interface tokens are in `src/ui/foundations.css`. These are **not** the theme's design tokens. Scope application chrome separately from native block previews and front-end documents. Use semantic CSS variables for chrome, not ad hoc hex values or edited-theme presets. Rebind shared state tokens on the navigation surface; portals, inspector and theme previews retain their independent styling. The default canvas is unpatterned. The historical wallpaper asset is retained for reference but not applied to the workspace. Use native components directly when appropriate and extract Pigment-specific components only when they encode a repeated convention. Prefer simple composition over wrappers for every WordPress primitive. Keep the existing WP Scripts production pipeline and dependency extraction; Storybook is a separate development-only preview.

Use compact 32px desktop navigation/control targets where appropriate, 44px minimum for touch controls, readable labels, visible focus, explicit pressed/selected states and meaningful accessible names. Avoid colour as the sole status signal. Use the token scale for repeated spacing and radius. Keep canvas dimensions independent of zoom.

## Styling architecture

Follow the [component styling contract](docs/design/styling-architecture.md) for CSS Modules, ownership, token usage and lint limits. Migrate legacy styles incrementally without changing approved visuals or native preview content.

## Pigment contract

- Use a single desktop application header. Sidebar visibility toggles are in the header overflow View group, not beside the logo or in a separate menu bar. Preserve adjustable sidebar widths, collapse/reopen behaviour and keyboard access. Keep Add frame beside the Frames heading. At 900px and below hide desktop toggles and keep the canvas mounted beneath one non-modal Layers or Inspector sheet. The bottom workspace toolbar contains Layers, Canvas, Tokens and Inspect. Tokens opens the existing inspector sheet with the token selection; Inspect restores the previous non-token selection for the current design (Global if none exists). Both share the existing sheet and selection store; the floating canvas toolbar contains viewing controls, not frame creation. Add frame beside the Frames heading uses the existing frame dialog. Retain contextual creation in the empty canvas and Isolate specimens. Sheets have accessible close and resize controls, three snap heights, and reduced-motion support. Selecting on the canvas does not open the Inspector automatically.
- 13px interface text, 12px metadata, 14px headings and 16px dialog titles. Use self-hosted Inter Variable (SIL OFL 1.1), installed as a pinned Fontsource dependency and built locally with WP Scripts. Use the system sans-serif stack only as fallback. Use weight 400 for text and values, 500 for labels and section headings, 600 for significant headings and 700 only for the brand. Use sentence case, 1.25 tight and 1.5 normal leading, and no decorative letter spacing. Never apply these roles to edited theme content. Use tabular numerals for dimensions and zoom; align controls to a 4px spacing rhythm.
- Use near-black (#17171B) for primary actions, ultramarine (#3030E8) for visible focus and canvas selection, neutral selected surfaces for navigation, and a light accent tint for active tools. Use neutral hover, explicit labels for status and warning/danger only where meaningful. Input boundaries and text must retain contrast; touch targets at least 44px in the mobile workspace. Avoid decorative motion.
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

Use the shared LayerRow and FrameSection for hierarchical navigation. Disclosure and selection are distinct native buttons; icons and indentation communicate hierarchy without decorative colour. PropertyRow separates the readable property label and explicit source (Inherited, Not set, Override) from the value. Reset is a labelled contextual action; complex JSON editing is progressively disclosed. Colour controls use the shared ColourField to display a literal or a resolved palette swatch, with an explicit missing-token state. Maintain keyboard and touch accessibility.

### Control state contract

Pigment owns button foreground and background pairs for default, hover, active, selected, disabled and keyboard focus states. Native WordPress button styles must not leak uncontrolled colours into chrome. The primary action is near-black (#17171B) with white text; brand and interaction use independent ultramarine tokens. Navigation selections remain neutral, while active tools use a restrained accent tint. Use muted green only for actual saved-draft and full-site preview indicators, with textual/accessible meaning; never mark the active canvas preview separately in the layer list. Active preview and selected style target are independent. No highlighted left edges on buttons. Keep focus distinct from selection. Renderer controls live in the shared frame settings dialog, only for sources supporting both renderers. They use two persistent labels and a sliding selection indicator, with reduced-motion support. Start in Focus on entry on all viewport sizes, preserving the saved frames and active frame. Use Previous/Next controls in the floating toolbar to cycle frames; omit the canvas footer. Canvas mode remains explicit. Selecting a frame or block in Layers never changes the open panel. Keep app header, frame header and navigation content inset from edges; do not inject padding or colours into the actual theme preview.

### Colour selection

All Pigment editable solid-colour fields use `ColourField`, a controlled component in `src/ui`. Use native WordPress ColorPicker for the custom picker; the token list is keyed by slug, not colour value. A token selection emits `var:preset|color|slug` and a custom selection emits a literal CSS colour after explicit Apply. Opening the picker or switching modes does not create an override. A missing reference remains intact until the user makes a selection. The parent PropertyRow owns inheritance and reset; the field is not a second source of truth. Use inline literal-only mode for palette and duotone definitions, where references could be circular or unsupported. Do not change WordPress's native block editor controls, or treat gradients and composite CSS values as solid colours. Desktop uses a popover; mobile uses a native modal.

### Shared property fields

See [native property field audit](docs/design/field-audit.md). Resolve editor choice by mode and property path, never by null schema marker. Use native preset metadata and preserve slug references. Prefer closed choices where possible; custom CSS is explicit, validated and applied deliberately. Radius and spacing support uniform and individual values. Unknown or composite native shapes remain available through advanced JSON. Do not create overrides while opening, previewing or switching editor modes.

Preset selection is conditional on actual applicable theme tokens. Never fabricate convenience presets or show an empty token tab. When tokens are absent, expose the appropriate custom control directly. Fixed CSS keyword choices are not presets and remain available.

### Shared property fields

See [native property field audit](docs/design/field-audit.md). Resolve editor choice by mode and property path, never by null schema marker. Use native preset metadata and preserve slug references. Prefer closed choices where possible; custom CSS is explicit, validated and applied deliberately. Radius and spacing support uniform and individual values. Unknown or composite native shapes remain available through advanced JSON. Do not create overrides while opening, previewing or switching editor modes.

Preset selection is conditional on actual applicable theme tokens. Never fabricate convenience presets or show an empty token tab. When tokens are absent, expose the appropriate custom control directly. Fixed CSS keyword choices are not presets and remain available.

Numeric fields use a numeric input and unit selector by default; preserve existing expressions in an explicit CSS mode. Visual keyword controls complement native choices. Media selection must reuse the WordPress media library, with an explicit Apply step. Shadow layer manipulation is local until Apply; opening a visual editor must not discard an existing value.

### WordPress component-first controls

See [component-suite audit](docs/design/component-suite-audit.md). Use native WordPress controls as the interaction foundation, styled with Pigment chrome tokens. Adapters preserve the domain value contract; do not mechanically replace slug-aware or partial-override fields with lossy native value interfaces. Search and large entity selections use native SearchControl and ComboboxControl. Scope styling to app chrome and its portals.


## Design lifecycle header (proposed iteration)

The active theme and named design form a breadcrumb. Live and Draft are explicit lifecycle states, independent of selection. Save is the primary action for either target; saving Live writes native Global Styles. The design dropdown is anchored to the name and chevron only: theme and lifecycle status are static text. Its content is a name field with a visually hidden accessible label, a separated list of designs, and one New design action. Publish, Duplicate and Delete belong in overflow; publication shows the old and new live status before confirmation. View site and Preview site are distinct external actions. History and advanced actions belong in overflow. The exact brand mark is retained and optically sized; mobile hides the brand and stacks the breadcrumb without wrapping the application header. Both sidebars remain visible by default and can be independently hidden or restored through the desktop overflow View group. Mobile continues using panel tabs.

### Inspector navigation and disclosure

Tokens and Global sit above Frames without a visible design-system heading; retain the accessible navigation label. The Frames heading has no count and uses an icon-only, accessibly labelled plus action. Use consistent simple stroke icons, including a hash-style frame glyph. Global and selected blocks use the same Styles/Settings controls; elements without settings expose styles only. Preserve native scope and preset semantics. Frame and nested layer trees, token groups and property accordions start collapsed. Keep disclosure state in the editor session; selecting a frame or block never expands its ancestors, and searching properties temporarily reveals matching groups. A collapsed ancestor containing a selected element uses the same neutral highlight with an accessible description. Use semantic nested lists and independently named disclosure buttons linked to their controlled lists; leaves have no disclosure button. Keep token management as a separate inspector, not a third global tab.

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

Communicate through hierarchy, terminology, specimens and available actions, not instructional panels. Group navigation from foundations to components without numbering, completion indicators or required order. Use the default inspector for a compact visual overview of actual available tokens. Keep the canvas visible. Reserve explanatory copy for consequential actions and disclose help contextually. Use Published styles for the native default live name, Save as draft for preserving live edits, Save draft for existing drafts and Publish for explicit live changes. Keep user-assigned names and the existing native draft promotion mechanism.

## Redesign integration and visual review

Target `redesign` for interface iterations until the full redesign is ready to release. Start each iteration from the latest redesign head. The first pass applies a coherent treatment to all shared controls and shell surfaces, then refine individual components in context. Keep the same required build and interaction checks, and use normal non-draft PRs and auto-merge where branch protection supports it. Human visual feedback informs subsequent iterations; it is not a per-PR merge gate. Only the final promotion to main requires an explicit release decision. Keep main changes synchronised when relevant through reviewed merges.

Use `design/comparison.json` to identify relevant real stories. Prefer local comparison when a runnable checkout is available; otherwise capture after merging to redesign. The post-merge design workflow builds main and redesign with identical Chromium runner, fonts, fixture data and viewport, and produces an advisory comparison artifact. Capture failure must not block otherwise valid PR merges. Review before/after/changed pixels and implementation diffs; never fabricate before images or approve baselines implicitly. Actual WordPress validation remains separate.

Initial control geometry uses 8px control, 12px overlay and 16px floating-toolbar radii. Native editable inputs and secondary actions use neutral filled surfaces with readable control edges; preserve explicit focus, native validation and touch sizing. Tabs remain compact and docked, property value columns receive slightly more space, and nested segmented containers use proportional radii. These are initial shared component treatments for rendered review, not a final visual sign-off.

### Compositional polish pass

The first rendered version was judged too close to the original administrative layout. The next treatment uses a distinct document/context cluster in the header, a neutral Draft pill, inset desktop panels with 8px canvas gutters and 12px panel corners, centered Focus composition where space permits, quieter inset inspector separators and stronger section typography, icon-labelled full-width inspector segments, tactile shared controls and an optically raised floating tool palette. Preserve existing control meanings, panel resizing/collapse, narrow/mobile sheets, native editing semantics and preview dimensions. Colour remains on the fluid mark, canvas selection, keyboard focus, enabled toggles and active tools, not publish actions or theme content. Review these as provisional compositions using the published real screenshots; no baseline approval implied.

### Signature component material

Keep the approved workspace layout and colour roles. The component studies establish distinct surface recipes: raised 9px charcoal primary actions with directional light and restrained rim, pale secondary actions with a fine visible edge, recessed 8px fields with one continuous numeric/unit surface, 42×24px native switches with a white 18px thumb, inset segmented tracks with raised light selection and ultramarine text, and 16px elevated overlays. Use these recipes through shared production components and native integration rather than individual decorative overrides. Preserve the native WP 6.9 toggle input, accessible labels, disabled/keyboard states, unit choice and Apply semantics. Animate the inspector selector and thumb with a restrained 200ms easing curve, only when reduced motion is not requested. Dark primary text surfaces retain white foreground; destructive and disabled actions remain flat semantic treatments. The edited website and actual colour swatches must never receive these gradients. Do not use shadows as the sole focus indicator. Keep 44px touch targets and inspect the real desktop/mobile workspace and native controls after integration. Values are a concrete implementation of the approved component studies, subject to rendered review.

### Inspector craftsmanship

Keep the current workspace architecture and signature button material. Inspector section labels use meaningful, muted 16px glyphs and clear text; expanded headings gain a quiet surface and stronger typography. Native disclosure and keyboard behaviour remain intact. Recessed editable fields use a dedicated contrast-preserving edge, explicit disabled treatment, one continuous composite input surface, and aligned units. The compact property grid gives values more space; preserve explicit source, reset and restore semantics, with an understated Override capsule and clearly interactive source links. Samples are distinct from editable fields and carry restrained boundaries. Review real expanded desktop properties alongside mobile, typography, search and token picker stories. See [professional reference notes](docs/design/references/inspector-craft.md).

### Unified workspace and disclosure system

All three workspace surfaces (header, navigation, inspector) share the white panel material, 12px panel radius, 8px workspace inset and subtle panel edge/shadow. The canvas remains neutral and independent. Mobile uses two deliberate header rows: document context first, actions second; keep the title and state readable and 44px touch targets. Hide the redundant theme breadcrumb at narrow widths and retain preview/publication and secondary actions in the existing overflow. Avoid fitting desktop controls into one compressed row. Preserve bottom navigation and usable canvas height.

All product disclosure UI uses `src/ui/disclosure.jsx` (Disclosure or DisclosureSection). No raw accordion markup or direct PanelBody in product components. Native details and WP PanelBody remain internal implementation primitives, preserving controlled expansion, keyboard navigation, accessible names and lifecycle. Both variants use the shared rounded header, restrained recessed surface, Lucide chevron and focus state; open inspector sections have a tinted heading and a single contained editing surface. Group style sections into Essentials, Layout and effects, and Advanced. Keep manual expansion and search/change reveal behaviour; no extra nested cards for each field. Review density and mobile header height in actual screenshots before further changes.
