# Pigment product context

## Purpose

A visual design workspace for WordPress block themes. Help people inspect, draft and refine global styles, tokens, and representative site compositions using existing WordPress capabilities.

## Users

WordPress designers, engineers and theme builders working on actual sites. They need a professional workspace where the canvas, design system and contextual inspector remain connected. Agents should be able to discover and use the same capabilities without replacing the WordPress editing model.

## Progressive theme design

Pigment should make developing or refining a WordPress theme approachable, with a useful visual design environment immediately available and powerful controls progressively disclosed. The following hierarchy reflects how design decisions propagate through a WordPress theme. It is a recommended mental model, not an enforced sequence, a separate data model or a definition of theme completeness.

| Level | Design focus |
| --- | --- |
| Foundations | Colour, typography, spacing, gradients, shadows and other native design tokens. |
| Global styles | Site-wide defaults, body typography, colours, layout widths and spacing. |
| Elements | Headings, links, buttons, captions and applicable interaction states. |
| Blocks | Representative core blocks, registered custom blocks, supported style variations and their states. |
| Patterns and compositions | Reusable content arrangements, cards, heroes and other representative combinations. |
| Template parts and templates | Headers, footers and complete responsive layouts, reviewed against real content and pages. |

Prefer design decisions at the highest appropriate scope. A block that already looks right through inherited styles does not need an override. Custom blocks may need little or no additional styling if they consume the theme's existing tokens and defaults; retain access to individual styling where supported. The hierarchy is a progression of design scope, not a strict dependency graph: designers can start with a page or composition and consolidate decisions back into foundations just as readily as they can work from foundations upwards.

## Low-setup workspace

- Be useful on entry, including on existing sites and newly activated block themes. Do not require an onboarding wizard, external service, manual design-system configuration or the creation of every preview before editing.
- Discover the available design surface from native WordPress capabilities and the active site's content. Curate representative, high-value previews first; make the wider catalogue discoverable on demand. Do not indiscriminately render every registered block or assume that all blocks support the same properties or states.
- Provide useful starter arrangements or optional groups of frames for typography, elements, common content blocks, patterns and responsive layouts. Reuse native specimens, the style book, isolation and existing canvas controls; keep generated frames editable, removable and rearrangeable like any other frame. Respect personal saved arrangements and intentionally empty canvases.
- Present actual theme output, including inherited styles, rather than imposing a sample aesthetic or creating overrides to make previews look complete.
- Use concise navigation groups and real visual specimens rather than explanatory onboarding copy. Saving work from published styles must create a draft; publishing must be an explicit decision.
- Do not require a particular design order, completion score or review checklist. A designer can move between levels freely and inspect the consequences of global changes against real pages.
- Make discovery and relevant operations equally useful to humans and agents. A structured design brief may be exported for external tools in future; the hierarchy itself does not depend on Figma or any other integration.

The desired outcome is a workspace where people can build and refine a coherent theme with minimal preparatory work, while retaining the full flexibility of WordPress.

## Design mode

Operate: users are completing precise editing tasks. Prioritise scanability, familiar control behaviour, consistency, trustworthy draft/publish states and an unobstructed canvas. Use the approved Pigment Monochrome Precision direction and canvas-first design contract in DESIGN.md. The application extends WordPress rather than introducing an alternative design format.

## Constraints

Extend WordPress rather than competing with it. Keep theme preview styling independent of application chrome. Preserve existing workflow and rendering semantics. Reuse native WordPress components and keep the review environment representative of production. Mobile review is distinct from full desktop editing.
