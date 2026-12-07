# Dashboard user/admin — 2026-12-07

## Delivered behavior

- Explicit personal/system/selected-user title, prominent return-to-system button and filter reset. URL-backed range, workflow, user, roster search/sort/page survive F5 and browser Back. Return clears user/search while retaining range/workflow. Permissions still determine effective scope and cache identity.
- Separate current attention, period results, active jobs and service heartbeat. Failed/unknown email backlog spans all dates; actionable review/reply counts remain today-only. No automatic probe, mailbox sync, reconciliation, send or state recovery.
- Unique URLs vs successful check records are separate. SMTP retry checkpoints count once. Cloudflare/Netcraft count SUBMITTED by business date, never infer takedown. Created/FILLED form tasks are separate from submissions and never expose their payload/capabilities.
- One metric per chart; numeric axis, touch/keyboard-selected exact values, zero-data state and daily table. Today remains a daily total; no invented hourly timestamps or unverified success rate.
- SQL roster search and descending metric sort before 50-row pagination, literal wildcard escaping, exact matching total and stable ties. CF results and queued/running/paused jobs, failed/unknown email columns are separated. Selected-user summaries do not show the system account card.
- Job list includes Quick Report, Check Domain, browser evidence and Domain Worker, plus CF snapshots. Full state totals are computed independently of the 20-job/20-CF detail limits. Processed-item progress includes errors/review/exclusions, so it is not labelled success. Foreign-owner workflow links remain absent.
- Shell and dashboard share the same worker-health query/cache. Health is independent of user/range filters and does not measure host CPU/RAM. No fixed healthy badge. Refresh errors preserve the timestamped last successful summary.
- Audit events include authorized actor display name and readable action labels. Audit permissions remain independent; event list is labelled as not workflow-filtered.

## Final validation

| Check | Result |
|---|---|
| Full backend unittest, isolated PostgreSQL 17 + Redis 7 | **458/458, zero skipped**, 263.784s |
| Dashboard PostgreSQL regression suite | **13/13** |
| Full frontend Vitest | **220/220**, 33 files, 68.42s |
| Dashboard frontend regressions | **11/11** |
| FE build/typecheck and ESLint | Passed; no lint warnings/errors |
| Python compileall and pip check | Passed |
| Fresh backend wheel | Built; installed-wheel packaging/smoke included in full suite |
| Built UI Chromium fixtures | Admin 1440×1000, admin 390×844, user 390×844: all passed |
| Browser assertions | No page JS errors or page-wide horizontal overflow; chart interaction, user selection, reload and return verified |
| Whitespace diff check | Passed |

Fixture screenshots were visually inspected for desktop/mobile layout; wide tables scroll inside their panel. Browser APIs use dummy data; nonlocal requests are blocked. Reproduce after FE build:

```powershell
.\backend\.venv\Scripts\python.exe docs/testing/dashboard-browser-fixture.py
```

Screenshots/results: [admin desktop](dashboard-2026-12-07/admin-1440.png), [admin mobile](dashboard-2026-12-07/admin-390.png), [user mobile](dashboard-2026-12-07/user-390.png), [machine-readable result](dashboard-2026-12-07/results.json).

Regression coverage includes cross-owner denial, removed feature/dashboard grants, view_all revocation, audit grant separation, URL tampering, invalid filters, Bangkok midnight, duplicate URL/day vs range totals, SMTP retry deduplication, FILLED vs submitted, CF phase totals, list truncation, literal `%`/`_` search, pagination, selected-user identity, accessible chart values and stale-data refresh failures.

The constant-query fixture verifies the same SQL count before/after adding 100 users, at most 50 statements and SELECT-only aggregation. Full-suite sample: 29 captured statements in each run (includes ORM transaction behavior), 0.317s for two summaries plus the 100-user insert; focused clean run captured 28 statements. This is a local fixture measurement, not a production latency or capacity guarantee. No per-user/per-domain request fan-out was added. Chart introduces no new dependency.

## Intermediate failures and corrections

- PostgreSQL found separate bind parameters for repeated JSON GROUP BY expressions; fixed by reusing the expression/subquery.
- A temporary edit had an unmatched parenthesis; compileall caught it and it was corrected before final runs.
- First broad FE run had two old greeting-heading expectations; updated to the explicit dashboard title while preserving auth/pending assertions.
- First broad BE run: 456 tests, one roster-sort fixture failure and one packaging skip. The assertion incorrectly assumed no other users had higher metrics; constrained its search to fixture users. Final full run uses a fresh isolated database and fresh wheel, with all 458 passing and no skips.
- Permission-revocation test initially asserted before React Query's scheduled render; it now flushes the notification before checking that cached foreign rows disappear. ESLint type/act issues were corrected; final lint passes.
- Initial browser fixture could not locate Radix's implicitly-labelled selector. Explicit accessible labels were added to dashboard selectors and the final real-browser fixture passes.
- A no-build-isolation wheel attempt lacked hatchling in the dev venv. Standard isolated pip wheel build succeeded; no project dependency was changed.

## Deployment and limits

No VPS access/deployment, production data change, env edit, RBAC reset or live SMTP/IMAP/provider operation was performed. Isolated test containers were separate from the existing local app DB/Redis and removed after completion.

Deploy BE + FE together. No new migration or env variable. After committing/pushing the source and allowing active jobs to drain safely, use the existing aaPanel deployment helper:

```bash
cd /www/wwwroot/domaincheck
git pull --ff-only
cd backend
python3 scripts/deploy_team.py --aapanel
```

Then refresh the browser. Smoke-test own scope, system scope, a selected user, F5/Back/return-to-all, feature/range selection and chart. Host CPU/RAM monitoring, historical Link Status and hourly series are not added: the existing saved sources do not provide those reliable aggregates.
