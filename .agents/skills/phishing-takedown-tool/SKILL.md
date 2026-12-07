---
name: phishing-takedown-tool
description: Develop or review domain checks, defensive takedown reporting, evidence, SMTP/IMAP, provider replies and owned web workers.
---

# Domain Check web workflows

Dashboard reviews must distinguish period outcomes, current all-date failed/unknown delivery backlog, today-only actionable review queues and service heartbeat. Aggregate saved state only; never probe/sync/reconcile while reading. FILLED forms do not prove submission; SUBMITTED does not prove takedown. Keep cross-owner summaries free of URLs, recipients, bodies, tokens and artifact references. Roster search/sort runs before SQL pagination; activity totals must include records beyond detail caps. Share worker-health cache with shell and use permission-scoped dashboard keys. Preserve URL filters across reload/Back while effective scopes remain server-authorized.

Read AGENTS.md first. The supported product is backend FastAPI/workers and
frontend React. Streamlit/desktop/old CLI and JSON worker/review/mail caches
were retired by explicit user instruction. Do not restore old-only features.
Shared code belongs to `domaincheck.engine`, never root wrappers, bare imports,
backend/compat or source-path fallback. Engine imports cannot read config.ini,
create/migrate runtime folders or write global CSV/JSON state.

## Scope and safety

- Backend uses explicit settings and owner-scoped DB/private artifacts. Keep
  config.ini, .env, data, reports, logs, existing builds and Chrome profiles at
  their current locations unless explicitly asked otherwise. Never print secrets
  or bundle real configuration. Only config examples belong in documentation.
- No real provider/SMTP/IMAP/suspect-URL activity without explicit authorization.
  Tests use mocks, temporary artifacts and isolated test DB/cache services.
- Every network request has a timeout; trusted APIs verify TLS. No exploitation,
  credential collection, evasive interaction or active browser form submission.

## Permissions and durable state

- Preserve owner/day/account scope on queries, preview/artifact download and
  commands. FE guards never replace API authorization/CSRF. Read current grants;
  permission edits preserve valid sessions only, never revive revoked/expired
  sessions. Keep worker authz invalidation and user-status revocation behavior.
- Seed catalog under the existing PostgreSQL advisory lock. Register new codes
  without automatically granting old roles; retire only explicit obsolete codes,
  never broadly reset grants or delete unknown permissions.
- Persisted engine/policy identifiers remain stable across code relocation,
  including historical legacy-* strings that bind caches/previews/fingerprints.
- Audit uses own scope unless view_all is granted, including anonymous scope.
  Allowlist metadata; never body/token/Cookie/password/IP/UA. Distinguish accepted
  commands from actual job/SMTP/provider outcomes. Do not audit normal polling.

## Checking and evidence

- Link Status observations of registration, DNS and HTTP remain independent.
  Only explicit WHOIS/RDAP hold proves hold. 404/410, WAF, DNS failure and timeout
  do not prove domain takedown. Keep OS DNS/public/mixed-IP guards and per-redirect
  checks; bound DNS and probes. Request-local streamed results are not DB history;
  reload clears them, recheck probes fresh, no CSV export.
  Extract registration names with the offline PSL PRIVATE section, preserving
  the label above radio.am/africa.com and other private suffixes. Never query
  parent public RDAP to establish a private child's registration status. Only
  fixed supported WHOIS routes with an exact Domain Name match may establish
  private EPP hold; unsupported/missing/mismatched responses stay UNKNOWN.
  Keep the original website host/URL for DNS/HTTP and handle bare suffix roots
  as their own public registrations.
  Launch both probe and nested WHOIS subprocesses with the explicit module
  domaincheck.core.link_status; __name__ becomes __main__ under -m. Validate
  changes to this boundary through real subprocesses using offline fixtures.
- Cloaking always probes HTTP profiles first. Playwright is passive verification,
  includes Googlebot Smartphone and preserves the approved representative pair.
  Terminal Cloudflare/DNS/browser pages are not cloaking; all-terminal results
  become BLOCKED_OR_UNAVAILABLE. Path probes do not add cloaking score.
- Normal Browser Evidence is separate from cloaking evidence. Capture only into
  explicit staging, validate images/manifest/hash, preserve source/destination
  facts and use passive/manual fallback. Manual normal evidence is 1–3 PNG/JPEG;
  confirmed cloaking requires a valid approved pair, manifest and file limits.
- Verified navigation remains opt-in for normal reports only: isolated allowed
  Register/Login anchor or non-submit data-href button, before/after images and
  navigation facts. Never type credentials, submit or download. Fail closed.
- External report text is English; UI Vietnamese labels must not leak into it.
  Original observed website titles/keywords can retain their language. URLScan
  remains removed, including legacy-string scrubbing at delivery boundaries.

## Domain Worker and review

- Explicit Domain Worker negative-contact cache clear uses existing
  domain_worker.clear_cache permission, CSRF and owner batch lock. Invalidate
  only today's excluded_no_email cache provenance, retain original checks and
  all delivery/evidence history. Reject active/paused/awaiting-send batches.
  No clear means the existing daily no-email reuse remains; never use reset to
  bypass sent/sending/unknown protections or automatically enqueue a new check.

- v4 precheck resolves contacts and cloaking in parallel by full URL. No-email
  cases are excluded before review; normal cases need valid Browser Evidence to
  become ready. Cloaking/evidence-review cases never enter automatic normal send.
- Domain Worker accepts fragment routes such as /wap/#/register. Preserve the
  fragment in URL identity, precheck, review and browser navigation; do not strip
  it to pass validation. Continue denying userinfo and private egress. Existing
  evidence URL secret redaction remains in place.
- Account scope is chosen before precheck and retained in job/review sources.
  Workspace restores only today's work using backend account timezone; stale
  query/storage selection cannot restore yesterday automatically. Historical
  batches are explicit/read-only; preserve active locks and all prior records.
- Ordinary batch send is DB-owned and checkpointed. Current ready results show
  per-account/recipient delivery, not a sent inference from one successful email.
  Batch delay uses durable next_run_at; reload does not enqueue or resend.
- Review uploads/preview/send operate on exact selected owned records, do not
  create worker jobs or widen account/day scope. Keep locks/version/hash bindings
  and immutable profile/logo/MIME/evidence. not_cloaking removes cloaking evidence
  and requires a separate normal report preview. Confirmed evidence remains truth
  even if later detector probes differ.

## Delivery and provider replies

- Use shared application dispatch/ledger and core mail transports. 465/ssl is
  implicit TLS, other ports default STARTTLS unless explicitly disabled. Keep
  allowlisted endpoints, timeout and send_message semantics. Retry once only for
  transient pre-DATA connection errors with the same Message-ID; never retry auth,
  sender or recipient failures. A disconnect after DATA is UNKNOWN, not failed.
- Commit intent before delivery, checkpoint each result immediately. Retry only
  missing/eligible failed deliveries; sent/already_sent/unknown are not reset.
  Sent copy uses the existing message and separate status, never resends SMTP.
- Provider synchronization is explicit, readonly/BODY.PEEK and isolated per folder
  and owned account; exact optional folder names remain configurable. Match replies
  to same-account thread/ticket/domain/provider, not unrelated Inbox/Junk messages.
  Keep immutable original/draft and exact preview bindings with explicit approval.
- Provider Replies web opens actionable Cloudflare cases without requiring an old
  delivery-log match, while keeping source account/thread/ledger checks. Other
  providers remain readonly. Preserve progress/run IDs, current list/draft state
  and safe browser capture diagnostics. No old JSON mail cache or threaded sender.
- Cloudflare Dashboard Cookie stays in the private runner RAM session. Configured
  Account ID takes priority unless a readable unambiguous Cookie account differs.
  Missing/unreadable account, settings mismatch and batch mismatch have distinct
  fixed codes. Keep profile/payload bindings, accepted/unknown protection and
  durable checkpoints; never resend by editing report text.

- Cloudflare Worker accepted-result dedupe is owner/day/cache-epoch scoped using
  the account timezone. New days and explicit cache clears permit fresh checks
  and newly confirmed submissions, preserving previous records and exact hashes.
  Cache clears rotate a separate persisted epoch under the owner lock; cleared
  batches cannot send. UNKNOWN/SUBMITTING remain protected across days/resets;
  never reset their outcomes or silently bypass provider-side duplicate checks.

## Quick Report and presentation

- WHOIS lookup results expose only explicitly labelled registrar abuse contacts,
  never an arbitrary email collected from the record. For radio.am/radio.fm,
  query each registered third-level name at the fixed CentralNic WHOIS endpoint;
  reject missing/mismatched records and never substitute the parent registration.
  Registrars vary between names under the same private suffix. Keep WHOIS reads
  bounded and never follow arbitrary referral hosts. Quick Report resolves
  explicit WHOIS abuse, RDAP, then static fallback and retains the RDAP registrar
  for form routing. New checks use the v2 registrar-abuse cache policy; retain
  historical engine bindings, previews and delivery records.

- Netcraft direct API action is explicit preview-then-submit with existing guards,
  no extra confirmation added by refactor. Other form actions remain fill-only;
  no submission/captcha automation. Show daily owned latest-per-workflow history,
  not just the last session operation. Cache clear does not delete DB history.
- Source extension is frontend/extensions; Vite packages its current manifest
  version. Version 3.1.0 has no local bridge or auto-submit branch; web tasks are
  exact-origin capability-bound and fill_only. An ignored installed-path copy can be explicitly refreshed to preserve
  unpacked Chrome IDs. Never modify profiles/install/reload automatically.
- Dashboard reads stored data only, respects feature permissions and personal/
  system scopes, and counts successful deliveries once. Pending review is today;
  historical results are not silently reintroduced as today's work.

## Validation and documentation

Form-open acknowledgements allow 20 seconds while ping keeps 2.5 seconds;
extension exchange HTTP is bounded at 15 seconds. Never replay on an uncertain
acknowledgement; ask operators to check tabs/task status before another action.
Netcraft/comparison reads do not gate opening extension forms. Keep toast text
UI-authored and safe; never expose raw extension/API errors or capabilities.

Netcraft GET status routes reuse the authenticated request session for get/find.
Quick Report keeps all cards and the original action/draft layout in a scrolling
list. Defer data queries until near viewport, not markup or user controls.
Preserve padding/counts/progress/numbering; no draft toggle or skeleton wrapper.
Batch status reads per QueryClient/owner into sequential requests of at most 50;
retain per-check cache/mutation locks, reject missing responses, never batch sends.
Bulk GET scopes every check by owner/workflow and every submission by owner/day/hash;
reuse request session, lock in stable order, return no preview bodies/artifacts.
Automatically load comparison drafts near viewport with at most two requests
running; skip cancelled queued work. Autofill does not require those reads.
Do not hold one bounded DB pool slot for auth and acquire a second for each
per-card status request. Caller-owned sessions are committed by their owner;
standalone service callers retain their own transaction. Preserve owner/day
scope, row locking and UNKNOWN recovery; do not merge submit intent/network
transactions into request transactions. Cover this boundary with a real
authenticated concurrent API burst on an isolated single-slot PostgreSQL pool.

Run direct and full backend unittest for core/worker/mail/parser changes. Use
isolated PostgreSQL/Redis and fresh-wheel smoke outside repo for architecture
changes; FE test/build/lint, compileall and pip check as appropriate. Useful
browser/cloaking characterizations and frozen dummy mail fixtures live in
backend/tests. Do not ship retired code solely to make old UI tests pass.
Update README, CLAUDE, docs/technical-guide.md, AGENTS and this skill when their
behavior/workflow changes. Do not restart a worker while it owns active work.

Windows worker shortcut: backend/run_all_workers.bat starts the all-job worker and private Cloudflare runner together in minimized consoles. Run once, keep API/FE separate, stop only when idle. Use --dry-run for launcher validation without claiming real work.

Standard local BE startup is python -m domaincheck (backend/run_backend.bat), supervising API + per-job-type worker processes + Cloudflare runner. Individual worker scripts are separate-service tools only. Never combine them with the supervisor. Local guard prevents duplicate launchers, not standalone workers; transition only when old workers are idle. API reload is isolated from worker lifecycle. Test launcher with mocks/dry-run without claiming queued work.

Team production uses independent Compose services; deploy_team.py builds before draining app services/migrating/restarting. Do not execute this against the user's live stack for validation. Queue slots are bounded per process, claims are owner/type fair under a short advisory transaction lock, browser capture is opt-in and all includes its worker. Graceful drain checkpoints the current item and requeues pending items on the same job; never reset sent/UNKNOWN to implement a restart. Heartbeat health is permission-filtered aggregate metadata only, no URLs/accounts/secrets. Worker slot limits do not replace SMTP-provider quotas or throttle every direct request. Validate a 20x50 mock-probe fixture against isolated PostgreSQL, mock SMTP and Cloudflare concurrency, fresh-wheel packaging, container builds and FE tests. See docs/team-deployment.md.

Team fairness uses one URL per turn and the owner's last-service time across batches, preserving job IDs/item checkpoints/order; derive failure counts from persisted items. Cover both 20x50 and 30x50 mocked-probe workloads, multi-owner rotation and restart without replay. Cloudflare capacity is per URL/step, not held by paused/delayed sessions; keep consent/profile checks inside each acquired step before its intent. Transient Redis heartbeat errors expire markers and retry without logging secret connection errors. Clean production images must install httpx as a runtime dependency and launch pinned Chromium under the non-root application user.

Dynadot Phishing (`dynadot_phishing`, extension 3.1.4) uses the supplied `_2` form field names on exact HTTPS www.dynadot.com/report-abuse. Fill Official Website and VPN/Proxy/user-agent with N/A, target hostname in domains and full URL in domain_path; preserve nonempty operator values. Select Phishing only for one exact native option; unobserved custom dropdowns remain manual. Never persist copied CAPTCHA tokens or touch upload/verification/Submit.

Private registrar contact sources (2026-11-07): africa.com uses the fixed HTTPS Gateway SRS /whois/whois.sh endpoint with Domain query parameter, TLS verification, timeout, no redirects, bounded streaming and preformatted-text-only parsing. hk.com uses the fixed TCP WHOIS server whois.udr.hk.com through the existing bounded socket helper; web CAPTCHA is only a manual fallback for unavailable/mismatched records. Require exact registered-name match before accepting registrar/explicitly labelled registrar abuse contacts. Marcaria has an officially verified static abuse fallback, applied only after resolving its registrar identity. Never automate CAPTCHA or substitute parent WHOIS/RDAP. This contact change does not modify Link Status routes. New Quick Report checks use v3-private-whois; preserve historical bindings and delivery locks. No new WHOIS dependency is required.


Verisign DNS Abuse (`verisign_dns_abuse`, extension 3.1.5): registry routing follows the existing catalog; never use parent .com for private namespaces. Exact HTTPS verisign.my.site.com /DNSAbuse and observed /ReportAbuse/ redirect only. Traverse nested open Lightning shadow roots under one c-abuse-form and unique stable field names. Choose DNS Abuse/PHISHING/exact TLD; check-domain and registrar come from the owner-bound task snapshot, original URL/draft/email remain intact. Date fields open their own lightning-datepicker and click the unique Today button (browser local day). Preserve operator values; unknown markup/conflicts/oversized drafts remain manual. Registrar may be empty. Next, CAPTCHA, attachments and Submit stay manual; operator reviews observation/registrar-notification facts. Never infer delivery or touch installed extension/profile automatically.

Verisign correction 3.1.6 / adapter 1.0.1: PHISHING reveals phishingDetails (brand_name); select category while waiting, then require/fill that input. Task data must traverse exchange → background storage → form-task-for-tab; test the final response for registrar and target_domain. Lightning synthetic shadow appears as physical light DOM in isolated content-script worlds; find calendar ancestors via parentElement OR native root.host. Verify actual fill in a CDP isolated world, not just the page world, and cover both DOM shapes with fixtures. Dates/brand/registrar confirmed using dummy data only, without Next or submission.


Quick Report extension compatibility: use manifest JSON module import for HMR-safe download version. Keep provider minimum versions in extensionCompatibility.ts; incompatible autofill must not create tasks and offers manual opening, while compatible forms remain usable on older installed versions. Verisign minimum is 3.1.6; older fill-only baseline is 3.1.0. Recheck handshake after manual extension reload. Version UX never replaces backend auth/owner/device/CSRF checks.


Environment layout is shared between local and VPS: frontend/.env owns VITE_FORM_ASSISTANT_EXTENSION_ID; backend/.env owns backend and infrastructure. Deploy helper/production Compose commands load --env-file .env --env-file ../frontend/.env from backend, then pass only the public ID as FE build arg. Do not duplicate the ID in backend env, read/copy actual secrets, or bundle env files. Both files must exist before real deployment. Dry-run remains read-only and never invokes Docker.


aaPanel VPS uses deploy_team.py --aapanel with compose.aapanel.yaml last on every command. Nginx owns public HTTPS; Caddy web serves HTTP only at host loopback 8088; DB/Redis have no host ports. Retain project names/volumes and internal service endpoints. Standalone Caddy 80/443 defaults must not be used on aaPanel accidentally. Read docs/aapanel-deployment.md; config rendering and dry-run are safe fixture checks, not a real VPS smoke or authorization to restart active workers.


Extension 3.1.7: default exact application origins are https://tool-check.camellrp.com, http://localhost:5173 and http://127.0.0.1:5173. Initialize device ID lazily once on authorized handshake, preserve existing ID. Legacy Options origin is additive to defaults. Exchange uses sender URL origin; status uses immutable per-task apiOrigin. Never trust a payload origin or enable arbitrary localhost ports. Default host permissions need no Options grant; custom origins still require explicit permission. No automatic extension reload/profile edits or submission.


Extension 3.1.8 pins a committed manifest public key and shared unpacked ID aaodigjnbngpggpgkphmeaakpfhehcpb. Never regenerate/change this key on updates. No private key is stored. FE falls back to bundledExtensionId when env is empty; an existing env override must be changed once by the operator before building for the shared package. Users migrating from path-based IDs may need to remove/reload the old extension and create fresh tasks. Do not modify actual env files or Chrome profiles automatically. The key/ID is public identity, not authorization. Chrome Web Store migration requires a separate key/ID transition plan.
