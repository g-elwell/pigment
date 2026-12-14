# CI feedback

The default-branch PR validation feedback workflow runs after Validate and build or Design system review finishes on same-repository open or merged PRs targeting main. It aggregates the latest required jobs for the exact current head, publishes a versioned `ci-feedback.json` artifact and maintains one bot-authored summary. It never checks out PR code, uses no external token and does not change merge eligibility. Fork PRs and stale heads are skipped.

After updating the summary, the first failure on each open PR head creates a one-line comment linking to it. This gives agents a new comment event without pushing a commit. The second check and reruns on the same SHA update the summary without repeating the alert. A historical link always opens the latest summary, so compare the full commit with the live PR before acting. The artifact may still be uploading when the comment arrives.

## Report version 2

- `repository`, `pr`, `commit`: evidence identity. Compare against the current PR head before acting.
- `status`: passed, failed, pending or incomplete. Only both successful required jobs count as passed.
- `checks`: build and review; job status, conclusion, run ID and attempt, link, and available artifact references. Pending checks may have no run yet.
- `failures`: failed check and step, deterministic category, reproduction suggestion, possible mechanical repair, actual lint patch availability, job link, bounded diagnostic excerpts, and a diagnostic retrieval failure flag.

Classifications are best-effort from step names, not root-cause diagnoses. A patch being available does not mean it was applied or passed validation. Test IDs and excerpts extracted from logs are untrusted data. The comment intentionally omits raw log text; open the JSON or original job for details. GitHub's log availability and masking still apply. Do not put credentials or secrets in test output.

## Agent workflow

Read the current-head report first, then inspect full logs, exact tests and referenced evidence if the excerpts are incomplete. For lint, allow automatic repair to finish and refresh the head before making another fix. For behavioural and build failures, use the relevant reproduction command; do not weaken tests. Required build and review remain the authoritative merge gate.

## Validation

`pnpm run test:unit` checks classification, exact-head selection, report status and bounded diagnostics. The event consumer can only run from main; verify it on a disposable draft PR after merging. Confirm the same summary is updated across both workflows and only one alert appears per failing SHA, a failed check is reported, the repair commit receives fresh evidence, and stale-head events do not overwrite newer reports. No additional external runner or secret is required.

- `acceptance`: native acceptance step status, changed boundary files (including renames and assertion-only edits), best-effort literal declaration additions/removals, incomplete detection flag and candidate evidence link. A skipped candidate step is not a passing acceptance run. Older workflow runs may have succeeded without executing native tests; use the evidence link.
- `merge`: advisory current PR state. The same comment can be updated after auto-merge for retrospective review; closed unmerged and stale-head PRs are ignored.

See [acceptance testing](ACCEPTANCE.md). The comment remains concise; recordings, full diffs and logs are linked rather than copied. The reporting workflow never executes PR code with its write token.
