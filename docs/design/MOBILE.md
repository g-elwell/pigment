# Mobile workspace design brief

Status: concept approved 16 December 2026; implementation and rendered validation required. Desktop remains approved apart from the explicitly approved shared document-toolbar refinement.

## Approved direction

- Use the same document identity treatment on all viewports: fluid-P mark, theme above design name, Live/Draft state and unsaved indicator. One chevron opens a single document menu. No wordmark, back button, split button or separate overflow.
- Save as draft / Save draft remains a direct neutral secondary action. Publication is the contrasting action within the opened document menu, with existing confirmation and revision checks. Keep review and preview beside it in a distinct contained surface. No redundant section titles or repeated document identity. Secondary document operations are progressively disclosed in the same menu; Exit to WordPress is available there.
- Layers, Tokens and Inspector open at maximum available height. Preserve the existing smaller snap heights, Canvas tab, selection and native viewport state. Keep the bottom navigation compact with accessible touch targets.
- Compact simple property rows where width permits. Show scalar values or token names in a single contextual value trigger on mobile; open the shared native editor in a dialog, retaining explicit Apply for custom values. Contextual value dialogs fit their contents with a bounded scrollable body on short viewports; they are not full-height workspace sheets. Keep simple selects and switches inline and complex fields and rows with multiple actions usable on narrow screens. Preserve source/reset/restore and all desktop capabilities. Avoid duplicate headings, dead space and excessive cards; grouping before explanation.
- Keep readable labels, 44px touch targets, safe areas, keyboard navigation, focus, scroll and native preview geometry. Do not change draft/publish semantics or create a separate mobile editor.

## Review

Capture actual mobile workspace, document menu, navigation, Tokens, collapsed/expanded inspector, dialogs and pickers. Check 320, 390 and 430px widths, short landscape and desktop at 1440px. Verify default full-height panels, resizing, close/reopen, single-row header, clipping, menu focus and existing save/publication journeys. Compare usable editing area to the former two-row header. The approved concept does not approve visual regression baselines automatically. Review actual WordPress rendering as well as shared Storybook fixtures; retain ordinary fast PR checks.
