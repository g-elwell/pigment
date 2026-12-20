# Settings field study

In Storybook open Compositions → Settings study. Both columns share synthetic values. The Stacked column reproduces the flag combination for a registered boolean. Aligned uses production PropertyRow. Open the layers control to see the source and any known boolean fallback. Content width is a simple text specimen for comparison, not the production dimension editor.

## Original behaviour

- src/ui/field-definitions.js identifies boolean settings. src/inspector.js uses a native ToggleControl with a visually hidden label, but sets wide for every recognised definition. Schema-only booleans can take a different layout.
- src/ui/property-row.jsx owns source, reset and change actions. Its CSS Module gives wide rows a separate heading with bottom margin. Right-aligning the switch in its own control container leaves the first line empty on the right.
- At 900px and below mobileCompact uses two columns only without change or reset actions. A new override can therefore move the switch. The generic compact grid gives controls 60% of available width even for a fixed-width switch.
- src/ui/wordpress.css already owns switch geometry and native input handling. Keep those shared. Avoid changing all wide fields as boxed, structured and preset inputs need room.
- FieldStack groups controls within a value. PropertyRow is the place to evaluate a boolean layout if this study is adopted.

## Review

Compare a 312px inspector in a desktop viewport with Narrow at 320px and 390px. Toggle Custom colours with Space, inspect the unsaved change and reset. Check that each source stays attached to its label and that long labels wrap without displacing the switch horizontally. Reset Default palette and restore its saved false override. An explicit value equal to inheritance must still show Reset. Check keyboard focus, touch targets and the text field separately.

This study does not exercise WordPress persistence or real theme resolution.

## Mixed fields and implementation checklist

Open Compositions → Settings study → Mixed. The two panels share synthetic values. Compare stacked controls with persistent sources against inline short values with contextual sources. Use Tab or hover a desktop row to reveal its source. Touch layouts keep sources visible and stack scalar controls so actions cannot squeeze translated labels. Reset Measurement unit to rem, then restore the saved px. The scale name is sample text, not a new WordPress setting.

- [x] Review #146 and #147 on main. The aligned switch holds its position. Source icons shift as actions appear. The generic compact grid changes layout on mobile when actions appear.
- [x] Compare native text, number, select and toggle fields in a 312px inspector and at mobile widths.
- [x] Use contextual sources and align short spacing scale values in production. Keep the change action at the leading edge of each property heading.
- [ ] Verify long translations and touch behaviour in the full WordPress inspector.
- [x] Align Allowed units, mark selected values and check keyboard selection and Reset at 320px and 1100px.
- [x] Check combined number and unit targets, invalid CSS feedback and disabled Apply.
- [x] Verify search clearing, focus return and keyboard result selection. Keep mobile search actions and results at least 44px tall.
- [x] Compare buttons with production panels. Use inspector sizing in the story and 44px mobile Close targets in dialogs with shared actions.
- [x] Check gradient CSS validation feedback, shadow reorder icon and touch targets, and textarea and segmented primitives in inspector context.
- [ ] Verify long translations, remaining basic controls and Settings in the full WordPress inspector.
- [x] Flatten token origin groups with dividers while keeping the shared Disclosure and default expansion.
- [ ] Review shared Disclosure sections, then compound editors and preset identity.
- [ ] Validate token detail navigation before changing interactions. Review remaining surfaces and finish the responsive accessibility audit.

Use the existing settings-comparison CI artifact for screenshots. The root vercel.json already builds Storybook for a preview deployment. Check the repository integration and access before enabling previews. Keep Pages restricted to validated main builds.
