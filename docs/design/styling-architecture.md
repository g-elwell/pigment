# Component styling architecture

Preserve the approved Pigment design and native WordPress controls. This contract concerns application chrome, never authored theme content.

## Ownership

- Foundations own semantic palette, type, space, radius and size tokens and contextual aliases.
- Use `src/ui/wordpress.css` for shared native controls and portal treatments; never target native theme content. Group repeated chrome scope selectors using native CSS nesting, preserving specificity and state order. Existing global styles are transitional.
- New component styles use a colocated CSS Module. Prefer a component directory with index.jsx and styles.module.css; a same-named sibling module is also valid for an existing component.
- Parents own placement of children, not their internal appearance. Expose a variant or shared primitive when required. Do not import another component's module, depend on generated names, or append corrective overrides to unrelated global styles.
- Prefer native WordPress props and explicit local classes. A locally scoped native class override is acceptable only when necessary. Document exceptions and keep portals correctly scoped.
- Use semantic tokens for colours, typography, repeatable spacing, radii and control sizes. Reserve raw dimensions for layout constraints, genuine optical adjustments or native preview geometry. Inline styles are for dynamic values such as zoom, coordinates and user-authored values, not static chrome.
- Prefer role/name queries in tests. Keep stable semantic test hooks only where needed; never target generated module names.

## Enforcement

The existing required build runs WordPress Scripts Stylelint and the Node unit suite. The project config extends the installed WordPress default and applies stricter checks to CSS Modules: at most two nesting levels, two combinators, specificity 0,3,0, no ID selectors, important declarations, duplicate selectors or declarations, raw hex, named colours or literal functional colours, and common literal typography and spacing values. Use tokens rather than circumventing these checks. Rules are errors.

Unit tests enforce a 250-line CSS Module limit and 300-line colocated component limit, including new components under src/ui/components. Existing oversized files are migration debt, not templates for new work. Do not split a cohesive component into arbitrary fragments or relax the rules merely to pass CI. Use a narrowly documented exception only when technically justified.

## Migration

The first pass establishes the module pattern and enforcement without changing intended appearance. Migrate one component family at a time; remove replaced rules from index.css, shell.css and studio.css (tokens.css has been retired). Keep existing component exports and shared production/Storybook imports. Do not add new global files beyond the foundations and scoped integration boundary. When a family is migrated, tighten its ownership and remove legacy exceptions. The current checks do not yet impose file ceilings on existing global sheets; their removal is the consolidation goal.

Review existing stories, add comparison states where missing, and validate rendered desktop and mobile results in Chromium and WebKit. Run native WordPress acceptance checks separately. Do not approve visual baselines as a side effect of migration. Keep visual refinements separate from the consolidation so regressions can be distinguished from intentional changes.
