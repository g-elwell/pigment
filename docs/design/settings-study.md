# Settings field study

Review only. In Storybook open Compositions → Settings study. Both columns share synthetic values. The current column reproduces the flag combination for a registered boolean. The aligned column changes layout only. Content width is a simple text specimen for comparison, not the production dimension editor.

## Source audit

- src/ui/field-definitions.js identifies boolean settings. src/inspector.js uses a native ToggleControl with a visually hidden label, but sets wide for every recognised definition. Schema-only booleans can take a different layout.
- src/ui/property-row.jsx owns source, reset and change actions. Its CSS Module gives wide rows a separate heading with bottom margin. Right-aligning the switch in its own control container leaves the first line empty on the right.
- At 900px and below mobileCompact uses two columns only without change or reset actions. A new override can therefore move the switch. The generic compact grid gives controls 60% of available width even for a fixed-width switch.
- src/ui/wordpress.css already owns switch geometry and native input handling. Keep those shared. Avoid changing all wide fields as boxed, structured and preset inputs need room.
- FieldStack groups controls within a value. PropertyRow is the place to evaluate a boolean layout if this study is adopted.

## Review

Compare a 312px inspector in a desktop viewport with Narrow at 320px and 390px. Toggle Custom colours with Space, inspect the unsaved change and reset. Check that each source stays attached to its label and that long labels wrap without displacing the switch horizontally. Reset Default palette and restore its saved false override. An explicit value equal to inheritance must still show Reset. Check keyboard focus, touch targets and the text field separately.

This study does not exercise WordPress persistence or real theme resolution. Before adoption, test a real global and block settings panel with a long translation. Move any approved rules into the shared row and remove comparison-only selectors.
