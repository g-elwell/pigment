# Acceptance testing

Pigment is a test bed for human-governed acceptance with autonomous delivery in
observe-first mode. A passing required CI run remains mandatory. Acceptance
changes are surfaced for retrospective review, not a separate approval gate.
Do not override explicit review-only work or branch protection. Production
repositories can require a designated human reviewer of the same boundary.

## What is accepted

The native WordPress 7.2 Playground suite is the small executable product
acceptance surface. The existing `playground/homepage.spec.mjs` and
`playground/responsive.spec.mjs` are the starting suite, retaining every
existing assertion; new journeys live under `playground/acceptance/`.
The homepage journey covers native rendering, interaction states, private
canvas persistence, safe saving of edited published styles as a draft, draft creation, stale publication, promotion, restoration,
cancellation and theme isolation. The responsive journey verifies native
viewport resolution and reset without changing live styles. The native
server ability journey exercises discovery, draft creation, targeted updates,
stale and live-target rejection, unauthenticated denial and reset through the
core REST interface. These are not exhaustive, and fixture tests are not equivalent to real WordPress evidence.

Known remaining priorities: full-site preview session/cache isolation,
private composition/source integrity, authenticated low-privilege denial and
native client ability registration/execution. Keep these visible until verified in
a suitable runtime; do not claim coverage from test titles or videos.

Use human-readable test names and meaningful steps. No separate behaviour
IDs, linked/gap status or engineering test mapping is required. Existing
legacy labels may be removed opportunistically without changing assertions.
Unit, smoke, Storybook and exploratory tests are agent-owned and still run
through their normal gates; they need not be mapped to acceptance tests.

## Lifecycle

In each PR declare acceptance impact: unchanged, extended, modified or removed,
with a short reason. Add or extend acceptance for a critical new user journey,
security/data integrity guarantee, intentional behavioural change or regression
in an important journey lacking coverage. Ordinary internal changes and minor
UI refinements usually only require engineering tests. Prefer native public
interfaces and outcome assertions. Where feasible demonstrate that a new or
regression test fails against the old implementation and passes the candidate.
Do not weaken a test to repair a failure; explicitly justify intentional
changes or removal, including what coverage replaces it where appropriate.

The acceptance boundary includes journey files, shared Playground setup,
configuration, blueprint and bundle, dependencies and the verification and
reporting workflows (see `scripts/acceptance.cjs`). CI diffs the PR and flags
all boundary file changes, including assertion-only edits, renames and removals.
Literal title changes are best-effort additional context, not a complete
semantic diff. The existing single CI feedback comment links to the authoritative
file diff and evidence, including for already auto-merged PRs. Review summaries
retrospectively and investigate skipped, removed or weakened assertions.
This is visibility, not tamper-proof enforcement; agents share repository
permissions. For production, protect acceptance inputs and workflow execution
and require review of changes (e.g. CODEOWNERS plus branch rules).

## Run and evidence

Build the canonical candidate bundle as described in DEVELOPMENT.md, then:

```sh
PLAYGROUND_CANDIDATE_BUNDLE=/tmp/pigment-playground.zip pnpm run test:acceptance
```

PRs affecting runtime or acceptance inputs exercise native acceptance once.
Record changed acceptance spec files (all when shared verification inputs
change) within the same run; ordinary product-only PRs do not record videos.
A JSON test report, failure traces and screenshots remain available. Required PR acceptance rejects skipped, expected-failure, flaky and empty runs; CI forbids focused tests. GitHub Actions stores raw
Playwright recordings in the existing candidate evidence artifact; the feedback
comment links to it. No videos are committed or public README media regenerated.
Recordings are supporting review evidence, not proof of invisible assertions.
Published smoke runs do not record acceptance video by default. The opt-in
public walkthrough and theme gallery remain independent.

Evaluate this experiment through merged PRs: acceptance suite size, unjustified
changes, missed coverage, recording cost, feedback usefulness, and repair
iterations. Do not add a bespoke governance or reporting platform.
