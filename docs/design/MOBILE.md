# Mobile workspace design brief

Status: exploration pending; desktop interface approved. The present two-row mobile header fixed clipping and target sizing, but the user has not approved its design. Scope this pass to the mobile workspace, without changing desktop appearance or native design semantics.

## Outcomes

- A dense, calm, app-like interface with meaningful information visible at a glance and substantially more canvas/inspector space.
- Desktop-equivalent capabilities remain available; their placement can change. Do not remove save, explicit publish, preview, design switching, undo/redo, frame creation, layer navigation, token editing, style scope, reset, source details or settings to achieve density.
- Explore a single compact document bar: identity/back, readable current design and lifecycle state, one contextual primary action or clear actions entry. Do not simply squeeze desktop buttons into one row. Move secondary actions to a contextual menu or sheet; consider alternative layouts if the primary action would become undiscoverable.
- Treat bottom navigation, floating canvas tools, sheet handles, sheet headers and property rows as one composition. Remove redundant labels, duplicate headings, dead space, excessive cards and unnecessary persistent controls. Prefer compact grouped control surfaces, adaptive sheet/full-height editing and meaningful property hierarchy.
- Maintain readable text, accessible names, visible focus, 44px touch hit areas (visual icons/surfaces may be smaller), sufficient contrast and safe-area handling. Avoid hover-only discovery. Keep canvas mounted and editing state intact when switching modes; preserve native WordPress preview dimensions and gesture/scroll behaviour.

## Review process

Inspect current actual browser captures first. Produce at least two materially different layout studies for the mobile workspace, with real controls/labels and existing behaviours. Review a compact header plus canvas, navigation, Tokens and Inspector (collapsed and expanded), picker/dialog and overflow. Use representative 320, 375/390 and 430px phone widths and a short landscape viewport; verify keyboard, clipping, horizontal overflow, safe areas and state transitions. Compare visible editing area and information density against the current two-row layout. Check desktop regression at the breakpoint and 1440px.

Prefer real Storybook exploration fixtures and native components; visual studies alone are not implementation evidence. No production mobile layout or screenshot baseline is approved implicitly. Present alternatives and trade-offs, obtain explicit visual approval, then implement the chosen direction and validate the real mobile WordPress workspace. Keep standard fast PR CI and additional visual evidence on demand.
