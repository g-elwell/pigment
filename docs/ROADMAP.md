# Product maturity plan

The approved desktop workspace is the product baseline. Prioritise real theme-design outcomes rather than indefinite visual polish. Sequence agreed 16 December 2026.

## 1. Consolidate the redesign

Retire the temporary integration branch as an active target; main is canonical. Single validated Storybook publication, ordinary fast PR gates, local on-demand visual comparisons. Consolidate design and validation contracts; preserve historical references and review evidence without relying on old artifacts. Refresh native README screenshots, walkthrough and theme gallery through the existing explicit media workflow. Do not add media generation to ordinary CI. A historical branch may be retained for provenance.

## 2. Mobile-only design pass

Desktop is approved; mobile composition is not. See [mobile design brief](design/MOBILE.md). Explore before changing production. Use the same capabilities, component language and stores. Prefer a compact app-like viewport with coherent contextual editing rather than a shrunken desktop. Validate actual layouts at narrow phone widths and request explicit visual approval before release.

## 3. Real theme-building exercises

Create a coherent design from a minimal native block theme and refine an existing representative theme. Work from foundations through global styles, elements, blocks, compositions and responsive templates as appropriate. Use native WordPress capabilities and saved drafts; discover missing capabilities and friction from observed tasks. Document representative journeys, time/steps and constraints, not a speculative feature backlog.

## 4. AI-assisted theme design

Exercise native server and contextual client abilities through a real agent client. Start from a design brief with no Pigment-specific instructions. Discover context, draft styles, inspect provenance, edit tokens/targets, compose representative previews and check the resulting design. Keep mutations explicit, revision-checked and draft-first; publication remains a human decision. Assess discoverability, errors, validation, visual feedback and parity with manual workflows. Implement only evidence-backed gaps. This and the preceding exercise form the next product milestone.

## 5. Production hardening

Close the [release validation gaps](VALIDATION.md): native lifecycle and preview safety, accessibility, compatibility, realistic multi-frame performance and robust agent operations. Treat release maturity as evidence, not feature count. Keep the existing engineering/acceptance discipline and avoid a bespoke governance platform.

This is a prioritised plan, not authorisation for autonomous implementation of every future item. Review outcomes and reprioritise after each milestone.
