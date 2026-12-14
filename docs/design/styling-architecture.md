# Component styling architecture

Preserve the approved Pigment design and native WordPress controls. This contract concerns application chrome, never authored theme content.

## Ownership

- Foundations own semantic palette, type, space, radius and size tokens and contextual aliases.
- Use `src/ui/wordpress.css` for shared native controls and portal treatments; never target native theme content. Group repeated chrome scope selectors using native CSS nesting, preserving specificity and state order. This includes WordPress admin host layout, native inspector PanelBody spacing and shared native touch target treatment.
- New component styles use a colocated CSS Module. Prefer a component directory with index.jsx and styles.module.css; a same-named sibling module is also valid for an existing component.
- Parents own placement of children, not their internal appearance. Expose a variant or shared primitive when required. Do not import another component's module, depend on generated names, or append corrective overrides to unrelated global styles.
- Prefer native WordPress props and explicit local classes. A locally scoped native class override is acceptable only when necessary. Document exceptions and keep portals correctly scoped.
- Use semantic tokens for colours, typography, repeatable spacing, radii and control sizes. Reserve raw dimensions for layout constraints, genuine optical adjustments or native preview geometry. Inline styles are for dynamic values such as zoom, coordinates and user-authored values, not static chrome.
- Prefer role/name queries in tests. Keep stable semantic test hooks only where needed; never target generated module names.

## Enforcement

The existing required build runs WordPress Scripts Stylelint and the Node unit suite. The project config extends the installed WordPress default and applies stricter checks to CSS Modules: at most two nesting levels, two combinators, specificity 0,3,0, no ID selectors, important declarations, duplicate selectors or declarations, raw hex, named colours or literal functional colours, and common literal typography and spacing values. Use tokens rather than circumventing these checks. Rules are errors.

Unit tests enforce a 250-line CSS Module limit and 300-line colocated component limit, including new components under src/ui/components. Existing oversized files are migration debt, not templates for new work. Do not split a cohesive component into arbitrary fragments or relax the rules merely to pass CI. Use a narrowly documented exception only when technically justified.

## Global stylesheet boundary

The legacy index.css, shell.css, tokens.css and studio.css files are retired. The only permitted production global stylesheets are foundations.css and wordpress.css. Keep shared production/Storybook imports and component exports. New application styling belongs to the component owner; do not recreate a shared catch-all stylesheet. The global allowlist and module limits are enforced in the required build.

Review existing stories, add comparison states where missing, and validate rendered desktop and mobile results in Chromium and WebKit. Run native WordPress acceptance checks separately. Do not approve visual baselines as a side effect of migration. Keep visual refinements separate from the consolidation so regressions can be distinguished from intentional changes.
