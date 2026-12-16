# Professional editor benchmark — inspector craft

Reference review, 16 December 2026. Public product documentation and published design rationale, not live sessions or measured pixel parity. Adopt interaction and composition principles, not the products' visual identities.

| Reference | Observed principle | Pigment implementation and review |
| --- | --- | --- |
| [Figma UI3 design rationale](https://www.figma.com/blog/our-approach-to-designing-ui3/) and [design panel](https://help.figma.com/hc/en-us/articles/360039832014-Design-prototype-and-explore-layer-properties-in-the-right-sidebar) | Contextual properties, accessible labels and fixed resizable panels; craft depends on controls and grouping. | Retain inset docked panels, meaningful category glyphs beside text, stronger section typography and visible open state. No additional canvas overlay. |
| [Framer property controls](https://www.framer.com/developers/property-controls) | Context-specific control types in the property panel. | Refine existing property registry and field compositions rather than generic form wrappers. |
| [Penpot tokens](https://help.penpot.dev/user-guide/design-systems/design-tokens/) | Token binding within numeric and colour fields. | Preserve existing preset identity and Apply boundaries; prioritise readable integrated swatches, unit controls and explicit inherited/override state. |
| [Linear UI redesign](https://linear.app/now/how-we-redesigned-the-linear-ui) and [2026 refresh](https://linear.app/now/behind-the-latest-design-refresh) | Reduce competing visual weight, align repeated elements and distinguish hierarchy. | Muted section icons and metadata, stronger headings, compact value-first grid, a dedicated disabled field material and quiet sample boundaries. |
| [Raycast visual direction](https://www.raycast.com/blog/a-fresh-look-and-feel) and [new Raycast](https://www.raycast.com/blog/the-new-raycast) | Focused, consistent configuration interactions. | One recessed field surface for text, numeric and searchable choices; focus belongs to the composite field. |

## Acceptance

Use the shared production components in the expanded inspector, original workspace, mobile sheet, property state, numeric, search, typography and colour stories. Verify accessible disclosure, source and reset behaviour, native input states, keyboard focus, touch sizing and theme isolation. Record screenshots before making further polish decisions. No claims of visual parity until inspected; no baseline regeneration or promotion to main.
