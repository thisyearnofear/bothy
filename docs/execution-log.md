# Execution log

## 26 December 2026 (late evening): warning-attribution fix deployed — A6108 rerun names the Environment Agency

**Fix.** `get_weather_warning` hard-coded "Met Office" in its description and
omitted `e.source` from every warning line, so the model repeated the only
issuer the interface offered. Warning lines now carry `Source:`, both tool
descriptions are issuer-neutral, and `finish()` flags any draft or causal-chain
issuer with no supporting ledger source via `verify:attribution` in the tool
trace — drafts are never rewritten. The issuer pattern also covers the `EA`
abbreviation the model actually used. Committed as part of `4cabc6c` plus the
follow-up pin; 80/80 agent tests, typecheck, lint and CI green.

**Deploy.** Source-only backup taken, committed tree overlaid onto the
`~/bothy` mirror on nuncio-vultr, agent service rebuilt and recreated; web
untouched. Health, scenarios and graph checks pass.

**Rerun.** A6108 flood replay at the same `at` as the retest
(`2026-02-12T16:00:00Z`, engine `llm`, first provider attempt): new case
`a-flood-r-A6108-1798314022756` in 17.4 s wall time. Identical deterministic
score (0.90966 HIGH) and evidence; one review, one audit, zero notifications.
The draft now reads "active EA AMBER flood warning (FW1)" with "Sources:
Environment Agency flood warning, …" — the misattribution is gone, and no
`verify:attribution` flag fired because the claim is now supported. New
receipt `6nw_zO6qnh-rVsYmBsFGURBnJzJ9P7Vpnbi03K8mHoc` confirmed in Arweave
block 2,070,724; all seven pinned receipts pass `scripts/verify-nosana.mjs`
with the negative control.

**Also landed.** README gained a "Decentralized compute track (Nosana)"
section so judges arriving from the article see the same evidence story;
`docs/nosana-follow-up-posts.md` scaffolds the two planned sequel posts.

## 26 December 2026 (evening): Nosana production provider live — duplicate-write incident found and fixed

**Provider.** The Nosana inference key was entered directly on nuncio
(least-privilege: credits read + inference use) and `qwen/qwen4-35b-a3b-basalt-ada`
via `https://inference.nosana.com/v1` became the production OpenAI-compatible
provider — Phase 1 of the entry plan completed.

**Baseline measurement.** Three production assessments (backtest r-A66, flood
r-A6108, live r-A5094) each produced **three** review rows and three audit
entries. Root cause: a Strands completion-detection failure, compounded by
write-capable fallback and finalisation paths — each control path could persist
its own copy.

**Fix `350d3db`.** All model-facing tools made side-effect-free:
`create_human_review` now only validates against `ReviewSchema` and returns a
proposal, and persistence is centralised in a single `finish()` write site in
`apps/agent/src/agent/loop.ts` — one pending assessment, one audit entry, the
proposal of a failed provider attempt discarded with it. Isolated replay
(network disabled, recorded proposals): 9 writes → 3 across the three routes.
Agent tests 6/6, lint clean.

**Production retest, same day.** One review row + one audit entry per run,
zero notifications, identical scores and evidence within each baseline/retest
pair; median pipeline-to-receipt improved 20.556 s → 11.865 s, and all three
retests completed on the first provider attempt. All six receipts verified on
Arweave (blocks 2070591 baseline / 2070612 retest) with a negative control;
verifier at `scripts/verify-nosana.mjs` (commit `da7909d`).

**Known limitation, disclosed.** The retest A6108 draft misattributes flood
warning FW1 to the Met Office instead of the Environment Agency; the draft was
left pending and the attribution gap is logged as a roadmap follow-up.

**Contest logistics.** HackerNoon article submitted to editorial review; contest
entry recorded via sponsored tags. CI visual QA is still red for the
pre-existing reduced-motion opacity issue on `/watch` — it fails on the baseline
commit too, so it is not a regression from this work.

## 26 December 2026: snapflip-vultr gone — tunnel defaults removed, local graph stores dropped

`snapflip-vultr` (the former Zetaris + Ollama host) is decommissioned and
unreachable (SSH and ports 22/3300/8888/11434 all time out); no replacement host
is provisioned. `scripts/federation.sh` and `scripts/model.sh` no longer default
to it — they require explicit `BOTHY_FED_HOST`/`BOTHY_MODEL_HOST` — and
`scripts/tunnel-keepalive.sh` only keeps configured lanes alive. Live Zetaris
and the VPS Ollama lane stay inert (prod already fell back to cloud/scripted;
see `docs/ops.md`). Locally, the two large prebuilt graph stores
(`supply_chain_deep`, `logistics_risk`, ~455 MB) were deleted to save space:
identical copies (same file counts) remain on `nuncio-vultr` under `~/bothy/graphs/`
and both stores reproduce from the public pack per `graphs/README.md`. The small
`graphs/default` store was kept (it is not in that recipe). Decision later the
same day: stay inert on Zetaris/Ollama (no replacement host). First off-box
Bothy backup taken to `snel-bot:~/bothy-backups/bothy-backup-20261226.tgz`
(31 MB, sha256 verified both ends; source+config, both Docker volumes, graphs
manifest — see `docs/ops.md` Backup). Restore drill passed same day; drill
copy deleted, old Nov 1 tarball pruned. Same day: Nosana entry plan adopted
(`docs/nosana-entry-plan.md`) — agent deployment restarted for the judge window
with a 288h timeout cap (~$14.40 worst case, manual stop 5 Jan), HackerNoon draft
restructured benefit-first; Phase 1 (Nosana LLM Inference as prod provider) awaits
the user entering a dashboard API key directly on nuncio.

## 1 November 2026: demo-readiness — sticky layout, anonymous cited-brief preview, live-Zetaris recording

**Why.** The Zetaris Demo Challenge needs a screen-recorded demo of the product with
Zetaris working live. A first cut was rejected (annotations on empty space,
crop-zooms hiding the UI, dull layout, and a sign-in wall in front of the brief).
Measured on prod after Analyze: no sticky progress rail (5-step rail scrolled away),
page 3.6 screens tall at 1080p, inconsistent column widths, coverage table 639 px in a
390 px viewport, map pins outside the viewport, and the brief gated behind the demo
IdP's invite passphrase (Caddy basic auth on `/idp/interaction/*`).

**Layout (`52f283a`).** One rail | main | aside grid at >=1280 px; the workflow rail is
sticky at >=1024 px; the Evidence snapshot is a sticky right-column card at >=1280 px;
the coverage table scrolls inside its own wrapper; decorative contours are clipped;
map country buttons are an inline chip row. Measured with a browser script at
1920x1080, 1280x720, 768x1024 and 390x844 after Analyze, at scrollY 0/1000/2000/3000:
`scrollWidth === innerWidth` and zero elements past the viewport outside intentional
scroll/clip containers; rail and snapshot stay inside the frame.

**Anonymous cited-brief preview (`18a27f3`, `859b551`, `42ffd4d`, `f62f9a0`).**
`POST /api/defense/briefs/preview` accepts only `{ runId }`, needs no session, and
persists **nothing**: no `defense_briefs` or `federated_runs` row, no audit entry, no
evidence anchoring, no case-memory write or read, no model assist. The response is the
same deterministic brief a draft produces, with `status: "preview"`, `preview: true`,
id `preview-<runId>`, no creator, and the live Zetaris captures inline as
`previewFederated` (a draft freezes them into `federated_runs`; a preview cannot, so the
browser resolves citations from the inline copy and never calls an authenticated
endpoint). Review, assignment and acknowledgment still require a named reviewer and are
unchanged — the rail now says "Needs a named reviewer" instead of "Locked — sign in".
Abuse protection (no per-IP limiter exists on the anonymous run endpoint either): a
per-runId result cache (10 min; an unavailable federation is not cached) and a
process-wide bucket of 12 uncached captures per minute, answering 429 + Retry-After.
`gallium-exposure` federates two Zetaris questions per uncached preview, so worst case is
about 24 SQL calls a minute. `draft()` is unchanged for authenticated callers (brief
construction was split into a private `compose()`; persistence stays in `draft()`).
UI wording fixed in `f62f9a0`: the busy label says "Querying Zetaris live…" for an
anonymous preview (it said "Saving…"), and the "sign in to inspect citations" hint no
longer shows on previews.

**Validation.** Agent suite 73 pass / 0 fail, web suite 153 pass / 0 fail, typecheck and
lint clean (three pre-existing warnings). New tests: preview returns cited claims with no
auth header; preview leaves `defense_briefs`/`defense_audit`/`federated_runs` unchanged
and never calls the anchor seam; injected-exec federation is cited inline; unavailable
Zetaris degrades to a stated gap; cache hit does not re-run SQL; the 13th uncached
preview in a minute returns 429 and recovers when the clock advances; authenticated draft
still writes exactly one brief; web preview renders Zetaris attribution without invoking
any authenticated fetch seam.

**Deployed.** Backup `~/backups/bothy-pre-preview-20261101-1551.tgz` (mode 600, excludes
`graphs/`), `git archive` overlay onto `~/bothy`, `docker compose -p bothy ... up -d
--build` (all services, then web only for `f62f9a0`). Live config (`deploy/.env.production`,
`.env.sso`, `invite.caddy`, `.invite-passphrase`) verified intact after each overlay.
Production check: `/api/health` ok; Analyze then Preview returns 200 in about 330 ms with
5 cited claims, banner "Preview · not saved · not approved", no authenticated requests.

**Finding: production has no Zetaris.** The prod agent has no `ZETARIS_*` settings (by
design: nuncio has 7.7 GB RAM and Zetaris stayed on `snapflip-vultr`), so a prod preview
reports both federated questions "unavailable" and states the gap — it does not fake data.

**Live-Zetaris recording.** A local production build (no dev badge) with an SSH tunnel to
Zetaris on `snapflip-vultr` (`ssh -N -L 3000:127.0.0.1:3000`, repo `.env` already points
at `localhost:3000`). Verified live: Ops inventory 4 of 4 rows, Cross-source reconciliation
6 of 6 rows (one Lightning SQL statement federating BOTHY_OPS, SEC_DATA and
COMPANY_DNS_EU), 11 cited claims (6 federated), citation self-check 35/35, 34 graph
rows, pinned commit `fa702a03`. Note `session.configured` is computed by the **agent**
(`createAuth`, `BOTHY_OIDC_*`), not the web: to make a local run read like prod
("Needs a named reviewer" rather than "SSO not configured") the agent was started with
loopback placeholder OIDC settings; no IdP ran and nobody signed in.
Capture: `agent-browser record` is 10 fps; Playwright `recordVideo` at viewport
1280x720 / DSF 1.5 only upscales; the working method is a 1920x1080 viewport with
`documentElement.style.zoom = 1.5` (1280 CSS px layout, native 1920x1080 raster, 25 fps).

**Not done / not claimed.** Production still shows no live Zetaris. `snapflip-vultr` is
being decommissioned: its Zetaris stack (about 10 GB of images from the private hackathon
registry, about 3.2 GB RAM, data under 100 MB) must be moved to a new Vultr host
(recommended 4 vCPU / 16 GB / 160 GB+, Los Angeles to share a private network with
nuncio); its Zetaris UI is currently bound to 0.0.0.0:3000 and should be loopback-only on
the new host. No global per-IP rate limit on anonymous endpoints. Nothing here is customer
data; demo data is synthetic/public.


## 30 October 2026 (late): production verified, pixel-diff goldens, strict CI

**Production live at bothy.trustfall.xyz.** DNS flipped to nuncio
(144.202.117.160); the apex had been serving the retired snapflip host — old
build, dead /api. ACME retried cleanly once LE's resolver caught up (a
`docker restart bothy-caddy` nudged the attempt). Mirror updated by `git
archive` overlay + `docker compose -p bothy ... up -d --build`; prod QA now
reads 8/8 at 100% — the same surface the local loop verifies.

**QA loop v2:** committed golden baselines (`qa/baseline/`) with pixelmatch
diffing — MapLibre canvas regions masked (external raster, nondeterministic),
canvas settle wait, enforced locally and note-only in CI (font AA is
platform-sensitive). Mobile coverage added at 390px — first run caught a real
135px overflow on /watch (timeline tag track missing an overflow clip).

**Strict CI:** `postgis/postgis` service in ci.yml, seeded, loop run with
`--require-200` on Postgres-backed routes — the live path is verified, not
just the degraded one. Motion-enabled axe pass added for watch + landing
(reduced-motion is blind to mid-animation contrast dips).

**Monolith done:** WatchDecisionAside was the last render seam — the page is
state + wiring at 832 lines (from 1,062).

**CI verified green:** first strict run failed on platform font-AA (page
heights differ Linux↔macOS goldens — the note-only-in-CI gate missed the
size-mismatch path); fixed, `verify` now passes 3m24s with seeded Postgres.

## 30 October 2026: look-and-fix loop, a11y enforcement, watch decomposition, anchors shipped

Catch-up entry — several sessions of work since 4 October.

**Visual QA loop** (`apps/web/scripts/qa-visual.mjs`, `npm -w @bothy/web run
qa:visual`): screenshots eight surfaces under `prefers-reduced-motion` and
scores them against docs/design.md rules — overflow, focus, stuck-invisible,
errored images, console noise, axe violations, honesty copy. Wired into CI on
every push/PR after build. Designed-degradation 5xx (JSON error body) reports
as notes; `--strict` counts them for a full stack.

**What the loop caught and fixed:** ScatterHeading SSR/hydration mismatch
(float normalization in inline styles → CSS custom properties); the Express 4
async-rejection crash that killed the whole agent on dead Postgres (handlers
wrapped, designed 503s); MapLibre's blue focus ring; five axe violation
classes (label/name mismatches, un-landmarked marking bar, aria-hidden
focusable, breathing contrast dip); then on the first *full-content* watch
run — once `/api/scenarios` answered live — MapLibre pin semantics (div →
button), unnamed landmarks, popup contrast. The popups were rendering on
MapLibre's white card bg because its stylesheet bundles after globals.css and
wins ties: all vendor overrides now `!important`, recorded as a trap in
design.md.

**Severity tokens split:** `riskColor` stays the ≥3:1 graphics token;
`riskTextColor` is the same hues at text-safe lightness (≥4.5:1 on --panel).
The first live run flagged 12 contrast findings — all closed.

**Watch monolith:** `app/watch/page.tsx` went 1,062 → 840 lines across six
extracted render-only components (routes rail, footer, error banner, empty
state, story strip, map stage). State and shared derivations stay in the
page; the map stage absorbed `series`/`mapBeats`/`selectedLiveWeather`
because only it consumes them.

**Ports:** web dev pinned to :8477 everywhere (dev script, QA default, CI,
docs, venue.sh). Common ports collide on this box — QA had been auditing an
SSH-tunnelled login page on :3000.

**Parallel session (noted for the record):** the Arweave anchor feature
(`be9331a` — AnchorStore, canonical payloads, AnchorCard verification UI)
and the production deploy (`51f1cf3` — Coolify/Traefik on nuncio-vultr,
api.bothy.trustfall.xyz + bothy.trustfall.xyz) landed concurrently and are
documented in docs/decentralize-ai-2026.md / docs/ops.md.

**Local DB:** Intel Macs get no Homebrew bottles; `postgres-app` cask
bundles PG14–18 + PostGIS + pgvector prebuilt — cluster initialised at
`~/Library/Application Support/Postgres/var-17-bothy` as fallback. The
`db-tunnel.sh` path to the VPS is the default and currently serves the
agent live.

## 4 October 2026: submission artefacts, proof work, and a reliability finding

EDTH submission prepared as team 19 on track 4. `docs/19_Bothy.pdf` rendered from
`docs/edth-deck.html` (6 pages, print-boxed, verified newer than the last deck
edit), demo video under `videos/bothy-edth-promo` with `assets/edth-demo.mp4`, and
submission screenshots in `assets/`. The pitch script was reviewed against the
claim boundaries; two corrections were recorded: the USGS concentration figure must
keep its `primary low-purity production` qualification and source attribution, and
the graph returns captured platform names rather than programme identities.

Evidence work, four new documents plus one instrument:

- `scripts/refusal-demo.sh` and [proof-no-self-approval.md](proof-no-self-approval.md)
  — three layers showing the agent cannot approve its own conclusion: it has no
  approval tool at all and `create_human_review` hard-codes `status: "pending"`;
  every approval-capable surface returns 503 when OIDC is unconfigured (captured
  live); and role separation is asserted by the suite. The script prints which of
  the two states it ran in, because a 503 proves fail-closed defaults but not role
  separation.
- [deployment-design.md](deployment-design.md) — three deployment modes, data
  classes, the four-variable identity-federation seam, an offline update/verify
  path, a ten-item gap register, and a twelve-line certification checklist. Design
  and gap register, not a certification.
- [graph-data-coverage.md](graph-data-coverage.md) — probed read-only against the
  live graph: only `Primary gallium` is wired into the bill of materials.
  `Primary germanium` and `Primary antimony` exist as nodes with zero upstream
  feeders, so a second-material demo returns empty and must not be promised.
  `chn-ownership`, `taiwan-chokepoint`, `sanctions-exposure` and `loitering-bom`
  all returned rows, which is the reuse demonstration that works today.
- [baseline-measurement.md](baseline-measurement.md) and
  `bench/gallium-bom-extract.csv` — 6,102 parent/child edges over 12 platforms
  (6 gallium-dependent, 6 decoys) as a hand-trace instrument. Bothy side measured
  at ~12 ms warm for 34 platforms across the whole graph (178 ms cold), end to end
  through the agent including the capture write. **The manual column is
  deliberately blank**: it requires a real stopwatch run and the builder is not an
  analyst.

Reliability finding, unfixed. The agent process was found dead mid-session. The log
traces it to `GET /api/subscriptions` (`server.ts:614` → `repo.ts:245`): an
unauthenticated async Express handler with no error handling, so an unreachable
`DATABASE_URL` produces an unhandled rejection and Node terminates the process.
That is the normal state for the defence demo, which does not need Postgres — so a
request to the legacy road route can take down the service the defence workspace
depends on. Recorded as G1 in the deployment design. The stack was restarted; the
defect was not re-triggered deliberately, and the single observed crash plus the
stack trace is the evidence.

Verification: 118 web and 32 agent TypeScript tests pass on this worktree (150
total, re-measured after the doc refresh); typecheck clean; lint clean apart from
the pre-existing `CaseList.tsx` unused-`compact`
warning. `docs/edth-submission-pack.md` had recorded 103 web for `9bf591a`; that
row now carries both numbers, since 118/32 was measured against uncommitted
changes and must be re-run on the final commit. No source files were
changed by this work; all additions are documentation, one shell script, and one
CSV. The 4 October UI surfaces (landing, stories, demo, lab, lane map, mission
sheets) were inventoried from code and routes, not re-verified in a browser here.
No deployment, publication, buyer contact, or paid inference occurred. No graph
write, seed, or reset was run; every graph query in this work was a read.

Same-day doc refresh: README rewritten to describe the whole app (surfaces, the
session bridge, a real/gated/missing split, topology, repository map, validation)
instead of only claim boundaries; `architecture.md` gained the current defence
topology beside the original Postgres diagram. Two README claims written from
assumption were corrected against the tree — `apps/demo-video` is a HyperFrames
composition, not Remotion, and the Python sidecar suite needs the qualification
below. `npm -w @bothy/agent run test:graph` fails here before any assertion runs:
the npm lifecycle shell starts the universal `/usr/local/bin/python3.14` as x86_64
while numpy's extension is arm64-only, so `import numpy` aborts. Running the same
discovery directly passes 6/6. This is a local Python install issue, not a sidecar
failure, and must not be reported either as passing via npm or as a broken test.

Further in the same refresh: `docs/edth-submission-pack.md` test rows now carry
118/32 beside the older `9bf591a` 103/32, the sidecar row records the npm/x86_64
qualification, and the visuals row states that `docs/19_Bothy.pdf` exists and was
re-rendered. `docs/edth-deck.html` claimed 135 TypeScript tests, which was stale by
15, so the deck and the rendered PDF were both refreshed; the PDF still reports 6
pages, and with no `pdftotext` available the corrected number was verified in the
source HTML rather than in the output. Undated verification lines in
`defence-prime-sample-onboarding.md` and `defense-product-flow.md` were dated and
pointed at the current counts rather than rewritten. `docs/ops.md` had one broken
relative link (`fly/DEPLOY.md` → `../fly/DEPLOY.md`); all relative links across
`README.md` and `docs/*.md` now resolve. Typecheck re-run clean after these edits.

## 3 October 2026: positioning and guided sample onboarding

Aligned landing, workspace, and defence header around a supply disruption and a
defensible next decision: what might be exposed, why evidence supports it, and
who checks consequences. Added `/defense?mode=onboarding`, a synthetic gallium
exercise with four role steps and six stress checks. Actual investigation opens
in a new tab so the guide remains available. No automatic completion claims,
private data intake, or invented customer results are introduced.

Verification: 91 web and 27 agent tests passed, web types/production build/diff
checks passed; lint retains the CaseList warning. Browser checks verified step
navigation, final-step boundary, six stress checks, and 390px layout without
horizontal overflow. This is guide/navigation verification, not the full live
rehearsal or buyer validation. See [sample onboarding](defence-prime-sample-onboarding.md).
Temporary preview stopped; changes remain uncommitted.

## 3 October 2026: workspace commit and reviewer finding reassessment

Committed the role-aware workspace, pilot onboarding, and presentation pass as
`bf8d979` locally. No push was requested for this step.

Implemented reviewer-only reassessment of completed owner findings. A nonempty
rationale records acceptance or further-verification required, without altering
owner outcome, task state, or the original approval. Evidence is checked and the
decision/audit persist transactionally. Duplicate reassessment is rejected.
Completed findings without reassessment return to the reviewer queue. Further
verification does not assign a new task automatically; the existing linked
revision flow provides a separately reviewed follow-up. Operational incident
closure and risk elimination remain outside this transition.

Verification: 89 web and 27 agent tests passed; typecheck, production build,
and diff checks passed. Lint retains the existing CaseList warning. Tests cover
wrong roles, duplicate decisions, evidence changes, audit rollback, immutable
owner findings, queue inclusion, and real proxy-to-agent acceptance. Browser
fixtures checked rationale/acceptance, retained owner finding, closure boundary,
and 390px layout without page overflow. This is not a new live IdP rehearsal.
Temporary preview was stopped; reassessment changes remain uncommitted.

## 3 October 2026: role-aware product entry and pilot onboarding

Changed `/defense` to a role-aware workspace, with explicit investigation mode
and compatible scenario links. Saved cases lead with brief stage, responsibility,
and permitted actions; retained evidence/revision controls follow. Home navigation
now opens the workspace. Reviewers default to awaiting review, owners to active
work, and analysts to accessible cases. These are UI defaults, not new authority.

Pilot onboarding now describes decision scope, evidence/access agreement, process
rehearsal, and acceptance. It collects contact interest only; no sensitive upload
or private deployment is implied. Owner outcome recording is explicitly distinct
from reviewer acceptance, reassessment, or operational case closure, which remain
unimplemented. See [product flow](defense-product-flow.md).

Verification: 88 web and 25 agent tests passed. Web types, production build and
diff checks passed; lint retains the existing CaseList warning. Combined checks
initially timed out and were rerun separately. Browser fixtures checked role entry,
sample navigation, onboarding without uploads, and 390px layout without overflow.
No new live graph/IdP rehearsal or buyer readiness claim is made. Temporary preview
was stopped; no data import, publication, or submission occurred.

## 3 October 2026: audience-facing presentation polish

Added a three-step investigation rail, captured platform/component/material
overview, presenter-controlled hierarchy reveal, selectable captured samples,
and short reduced-motion-aware stagger. Gallium-chain replaces its duplicate
summary; saved-work navigation, raw findings, and version hashes use disclosure.
Evidence, persisted claims, role checks, and decision transitions are unchanged.
The overview explicitly groups connectivity rather than asserting direct edges;
synthetic identity and bounded traversal limits remain visible.

Verification: 84 web and 25 agent tests passed; types, production build, and diff
checks passed. Lint has the existing `CaseList` warning. Production-preview
browser fixtures confirmed reveal, sample reset, eight stages, disabled animation
under reduced motion, and 390px layout without horizontal overflow. Editing-time
hot reload produced duplicate UI; clean production preview verification passed.
This was a presentation fixture rehearsal, not a new live graph/IdP validation.
See [demo stagecraft](edth-demo-stagecraft.md) for presenter beats. No audience
reaction study, final PDF/video, external publication, or submission is claimed.

## 3 October 2026: real local browser SSO and owned-action rehearsal

Added a disposable loopback OIDC-provider launcher with ephemeral signing/client/
session secrets, fixed synthetic accounts, and a temporary ledger. Docker/Java
were unavailable, so `oidc-provider` 9.12.2 was used as a development dependency.
Agent HTTP identity endpoints require explicit development-only loopback opt-in;
production remains HTTPS-only. Added optional RFC 8707 resource-indicator support
and fixed the sign-in return link's first-render hydration mismatch.

Real browser authorization/consent and confidential code exchange succeeded.
Agent signature/JWKS/issuer/audience verification returned subject reviewer.
Live gallium capture was drafted, approved, and assigned to owner. After separate
application/provider logout, owner login returned to the saved brief and enabled
acknowledgment/outcome. Persisted audit recorded reviewer approved/assigned and
owner acknowledged/completed. No fetch mocking, token insertion or cookie
injection was used. See [local SSO runbook](demo-sso-rehearsal.md) and screenshots
`assets/edth-sso-assignment.png` / `assets/edth-sso-outcome.png`.

Browser datetime fill needed standard input/change events to update React state;
the actual assigned due time was read back independently. Fixed-account identity
selection is deliberately local/demo-only, not real user authentication. No buyer
IdP or production deployment is certified. Rehearsal services were stopped.

A combined verification command timed out; isolated reruns passed 81 web and
25 agent tests with no leftover rehearsal processes. Earlier Python graph suite
passed six tests. Final production build, typecheck, launcher syntax, and diff
checks passed; lint had zero errors and the existing `CaseList` warning. No secrets
were written to configuration files or committed; no buyer data, external send,
paid inference, public upload or submission occurred.

## 3 October 2026: live gallium explanation and submission visuals

Validated the bounded typed `gallium-chain` query against the existing local
starter graph in a separate loopback in-memory TuringDB daemon at :6688.
Graph history returned `fa702a0364247caf` and an empty initial revision.
Ten chain rows returned, including a synthetic IFV fire-control path through
laser diode, GaAs substrate wafer, and primary gallium. Final material traversal
spans 1–4 edges; intermediate material names are not returned. No actual weapon
BOM, total exposure, or production-loss claim is implied.

Added the exact query to the catalogue and read policy, a chain explanation
component for new/saved cases, separately linked USGS/Commission supply context,
and graph-specific synthetic provenance. Rehearsed real browser → disposable
agent ledger → isolated sidecar → graph, without mocked browser responses.
The captured query reported 41.2ms in this run; this is one observation, not a
benchmark. Stopping the sidecar and rerunning produced a visible failure while
preserving the prior capture. At 390px, document width remained 390px and all
eight rendered stages were present.

Saved actual desktop/mobile screenshots under `assets/edth-gallium-*.png` and
created `docs/edth-deck.html`, a six-slide print-ready draft. Browser rendering
confirmed six slides and successful loading of the live screenshot. No final
PDF or video is produced. Team number, demo-video link, and event-period
contribution attribution still need finalization.

Verification: 80 web and 24 agent tests passed, six Python boundary tests passed,
production build/typecheck/diff checks passed. Lint has zero errors and the
existing `CaseList` warning. No configured browser IdP was available; the live
rehearsal stops at capture/rendering and the authenticated review journey remains
test-backed rather than freshly browser-proven. No retained case ledger was used;
startup created runtime directories in the graph root despite in-memory mode.
No graph writes, simulation, seed/reset, paid inference, public upload or
submission occurred. Temporary services were stopped after rehearsal.


## 3 October 2026: European defence submission preparation

Committed and pushed domain/case continuity, focused work views, and linked
revisions as `2f42123`. Before push, 79 web and 24 agent tests and typecheck passed;
staged lint and secret checks passed. The unrelated `.commandcode/` directory
was excluded.

Prepared [EDTH submission pack](edth-submission-pack.md): six-slide outline,
pitch draft, demonstration/failure rehearsal, dated contribution ledger, jury
answers, and go/no-go criteria. Refreshed the older submission plan's current
workflow description. Venue script checks and demo door now target `/defense`
instead of the historical watch room; its warm-up queries were checked against
the read catalogue and are already allowed. Script syntax and diff checks passed.

Six Python graph boundary tests passed; these use mocked clients, not live graph
validation. TuringDB binary and supply-chain/logistics graph directories are
present locally, but the graph/sidecar/agent/web services were not running and
were not started in this preparation step. No live graph/IdP walkthrough,
PDF/video production, public upload, organizer contact, or submission occurred.

Official-source checks found that the retrieved London hackathon listing shows
completed June 26 through 28 dates without a stated year; it gives PDF/video and
three-minute pitch/two-minute Q&A guidance, not a verified upcoming deadline.
The October 1 through 8, 2026 Defence Tech Days page links a different hackathon
URL which currently returns page-not-found. Event/track, eligibility, deadline,
team number, submission channel, and build-window attribution need confirmation.

## 3 October 2026: focused work views and linked revisions

Implemented finite, role-scoped all/review/assignment/current-owner work views.
Review and assignment require reviewer authority; active work requires the
verified action owner and excludes completed tasks. Filters preserve existing
case access and bounded pagination.

Accessible analysts/reviewers can recapture the same exposure question and create
a parent-linked pending brief. Server validation requires a distinct pinned
capture of the same scenario/graph/query and intact parent evidence. Child creation
and `revision_created` audit are transactional; parent evidence, decision, action,
and audit are unchanged. No approval/action inheritance or automatic supersession
is implied. Branches are permitted; consolidated revision history remains future work.

Prepared [flood operator validation brief](flood-operator-validation-brief.md)
with candidate user/decision, interview/task script, authority/data questions,
and acceptance proposal. No operator was consulted and no validation is claimed.

Verification: 79 web tests and 24 agent tests passed; production build, typecheck,
and diff checks passed. Lint has zero errors and the existing `CaseList` warning.
Tests cover finite route/body contracts, role/stage filtering, bridge revision
creation, inaccessible parents, unpinned/same-capture rejection, and unchanged
parent evidence/state/audit. Synthetic browser-tab rehearsal confirmed review
filter exclusion, separate pending-revision link, retained parent approval, and
390px layout without horizontal overflow. No real IdP/live graph, outreach,
customer import, deployment, external dispatch, or paid inference was performed.


## 3 October 2026: domain workspaces and defence case continuity

Accepted organization: one accountable case contract with separate domain
workspaces. Defence remains the active product; flood resilience is a discovery
track with a seeded replay. [Domain workspaces](domain-workspaces.md) defines
users, evidence categories, authority boundaries, and the proposed flood action
journey. Flood cards and the watch header now explicitly distinguish seeded
replay/training from live monitoring and prevention claims.

Implemented bounded, server-scoped saved-case pages, a reviewer-only configured
owner endpoint/picker, and a dedicated retained-evidence reopen view. Additive
SQLite expression indexes preserve existing serialized records and audit data.
Case-page summaries omit claims and outcome text. Identity/filter query parameters
are refused; roles and subject come from verified server authority. Offset pages
are deterministic for a fixed collection, but may shift when new records arrive.

Verification: 77 web tests and 22 agent tests passed; typecheck, production build,
and diff checks passed. Lint has zero errors and the existing `CaseList` warning.
Tests cover case isolation, bounded pagination, idempotent index creation,
reviewer-only owner access, and the real browser-bridge-to-agent discovery/action
journey. Browser-tab synthetic fixtures checked saved exposure, eligible-owner
selection, saved-case links, absence of graph-query UI on reopening, and 390px
layout without horizontal overflow. Final empty-claim/signed-out copy refinements
were build-checked after that browser rehearsal.

No live flood ingestion, real buyer IdP, retained customer-data migration,
deployment, external dispatch, or paid inference was performed. Specialized
review/work filters, cursor pagination, display-name directory, customer tenancy,
revision linkage, and committed browser automation remain follow-up work.


## 3 October 2026: defence workspace and case-access follow-up

Recorded using this session's local date; the existing SSO entry below retains
its original 4 October heading. See [slice one](defense-workspace-slice-one.md)
and [slice two](defense-workspace-slice-two.md) for detailed changes and limits.

Implemented catalogue recovery, captured-platform gallium summary, brief-first
ordering, stored-evidence citation navigation, status-specific recovery, and
synthetic-demo creator/assigned-owner/reviewer case access. Browser drafting
requires the existing session bridge; the agent permits anonymous synthetic
drafts and records a verified creator when a bearer is supplied.

Verification: 76 web tests and 21 agent tests passed; typecheck, production web
build, and diff checks passed. Lint had zero errors and the existing `CaseList`
unused-argument warning. Browser-tab synthetic rehearsals checked reconnect,
duplicate-name counts, row-60 selection/focus, conflict-note retention, and
390px layout without horizontal overflow. The final conflict-control lock was
checked by build/types rather than another browser rehearsal.

No real IdP/live graph rehearsal, customer-data import, deployment, external
messages, or paid inference was performed. No queues, owner directory, customer
tenancy, or committed browser suite is claimed. Phase 1/2 operational gates remain
open. Reviewer access is explicitly deployment-wide for synthetic demo records;
legacy records receive no inferred creator.

## 4 October 2026: browser SSO session bridge

**Baseline:** `b56e188`. This slice closes the browser sign-in gap only. It does
not touch the road/flood track, the agent loop, or the graph sidecar.

### Implemented

- Web app is now a backend-for-frontend. `app/api/auth/{login,callback,logout}`
  performs authorization code + PKCE (S256) with state and nonce, exchanges the
  code server-side, and stores the access token in an encrypted HttpOnly/Secure/
  SameSite=Lax `bt_sess` cookie (A256GCM, key derived from
  `BOTHY_SESSION_SECRET`). Expired sessions refresh once, then fail to 401.
- `app/api/defense/[...path]` forwards `Authorization: Bearer …` to the agent.
  It allowlists the nine defence route shapes, allowlists request body fields,
  strips any browser-supplied `Authorization` header, checks `Origin` on writes,
  and preserves the agent's 401/403/409/503 verbatim rather than collapsing
  them to 502. The agent never receives a cookie.
- `/defense` resolves the session server-side so the first paint is correct, and
  surfaces explicit sign-in / "SSO not configured" states, the verified subject,
  and sign-out.
- `next.config.ts` now excludes `/api/defense` and `/api/auth` from the
  `/api/:path*` agent rewrite.

### Correction made during this slice

The first implementation assumed a filesystem route handler would outrank the
`/api/:path*` rewrite. That was wrong. Per Next's documented routing order a
bare-array rewrite is `afterFiles` (step 6), checked **before** dynamic routes
(step 7), so it shadowed `app/api/defense/[...path]` and forwarded review
traffic to the agent with no token — `/api/auth/*` only worked because it is a
static route served at step 5. Caught by a local HTTP check against the running
app, not by unit tests, and fixed with an explicit rewrite exclusion.

Also fixed: `A256GCM` requires exactly 32 bytes, so a longer
`BOTHY_SESSION_SECRET` threw at seal time. The key is now SHA-256-derived from
the configured secret, domain-separated per purpose.

### Validation

- `npm test`: **87 passing** (67 new web + 20 agent), 0 failing.
- `npm run typecheck`, production web build, `git diff --check`,
  `scripts/check-secrets.sh`: passed.
- `npm run lint`: zero errors; the same pre-existing unused `compact` warning
  in `CaseList.tsx`.
- New web suite: fail-closed SSO config matrix, PKCE S256, encrypted-cookie
  round-trip plus wrong-key and tamper rejection, route/body allowlist, CSRF
  origin checks, status passthrough, and a full brief → review → assign →
  acknowledge → outcome journey driven through the **real** agent
  `defenseRouter` (not a mock).
- Local HTTP check against a running build with a stub agent: cookie was
  converted to `Authorization: Bearer …`; the agent saw **no** cookie; a client
  `Authorization: Bearer ATTACKER` header was stripped; smuggled `subject` and
  `evidenceHash` were dropped from the forwarded body; cross-origin write
  returned 403; a non-allowlisted path returned 404; `/api/graph/health` still
  proxied to the agent; unconfigured `/api/auth/login` returned 503.

### Not done / not claimed

- Never exercised against a real identity provider. No buyer IdP, no live
  authorization code exchange. All identity testing used locally minted
  test-only keys.
- No live graph writes/simulation, paid inference, external message, deployment,
  or hackathon submission.
- Phase 2 walkthrough packaging, EDTH submission evidence, freezing the road
  demo, and the Phase 4 freshness worker are all still outstanding.

## 3 October 2026: focus and trust foundation

**Baseline:** `a1b97ca`. Pre-existing: winter/flood scoring and replay, Strands
and scripted brains, TuringDB catalogue/sidecar, simulation/diff, SQLite witness
and digest storage, pilot pages. Do not claim these as newly built here.

**This slice:** documentation and steering focused on defence programme-impact
briefs; independent defence workspace; graph API contract corrections;
server-captured witness evidence instead of browser-authored rows; approval-gated
email queue/sender; opt-in Nebius provider configuration; regression tests.

### Implemented

- Defence-focused landing and `/defense`, independent of the road catalogue.
  Primary gallium question, all eight catalogue questions, tabular results,
  visible source/coverage caveats, and advanced replay/simulation controls.
- Catalogue/bench response envelopes and pilot-count route corrected; scenario
  selection clears prior results/exports, and witness rerun links preserve the
  selected defence question.
- Captured graph runs persist in SQLite. Witness creation accepts only `runId`,
  rejects caller-authored evidence/approval fields, retains all captured rows,
  and exports provenance plus an explicit unapproved boundary. Legacy packs are
  labelled separately; HEAD captures disclose the absence of commit pinning.
- Pending-only road decisions; email queueing moved to approval; sender
  independently excludes pending/rejected rows. Log-only delivery does not
  expose recipient/body or mark mail sent. External dispatch requires a token.
- No unrelated loitering-munition lookup during a scripted road assessment.
- Faint-text contrast increased; misleading illustrative-replay language
  corrected. Pilot fallback admits when contact details were not retained.
- Server-only Nebius provider requires explicit key, endpoint, and model.
  Configuration is connected mode and has not been exercised against Nebius.

### Validation

- `npm test`: **11 passing** regression tests, using dummy provider config and
  mocked email transport; no real message or inference.
- `npm run typecheck`: passed across both apps.
- `npm run lint`: zero errors; one existing unused `compact` warning in
  `CaseList.tsx`.
- `npm -w @bothy/web run build`: passed, including `/defense`.
- `git diff --check` and witness QR Python syntax: passed.
- Isolated API with temporary SQLite and deliberately unavailable local
  Postgres: real catalogue query returned **34 gallium-dependent platforms**;
  witness hash/rows matched; forged fields rejected (400), unknown run/scenario
  rejected (404). Road catalogue returned 503 without crashing defence.
- Captured runs and witness links survived an API restart; hash chain continued.
- Actual Next same-origin proxy: `/`, `/defense`, `/watch`, witness page, catalogue,
  scenario run, export, and explicit-commit replay passed. No branch mutation
  or external email/inference was performed.
- Browser: analyze → export → witness → reopen selected question passed using
  the isolated API. At 390px, no horizontal document overflow; result starts
  around 504px, evidence around 1,095px after capping the row viewport.
  Faint-on-panel contrast measured **4.83:1**. Screenshot capture was unavailable
  during the earlier review; these are DOM/interaction checks, not visual certification.

### Outstanding at phase 0 (updated by the next slice below)

Authentication/roles, atomic decision + audit + outbox, sidecar request
isolation/read-only enforcement, automatic commit pinning and model-version
binding, private sharing, a complete defence brief/action/outcome journey,
real-data pilot validation, background monitoring, and live eligible NVIDIA
inference on Nebius. Explicit-commit replay is verified; it does not make every
HEAD export reproducible.

No submission, deployment, paid inference, buyer outreach, or external email is
part of this local implementation slice.

## 3 October 2026: isolated evidence and verified review

**Baseline:** `b9ebc61`, committed locally at the user's request, not pushed.
The next slice preserves the existing stack and uses a standard OIDC bearer
adapter selected by the user, rather than adding local passwords.

### Implemented

- Exact reviewed read catalogue enforced in both agent and Python bridge,
  including rejection before contacting a legacy sidecar. No public change
  lifecycle or submit route. A fresh client owns each graph/commit/change and
  closes its HTTP transport; database transport is loopback-only.
- HEAD resolved to a concrete revision before execution. Captures retain the
  actual revision and query SHA-256; witness v2 includes both. Old unpinned
  captures remain readable as witnesses but cannot become new briefs.
- `jose` OIDC API access-token verification: RS256/ES256, issuer, dedicated
  audience, subject and expiry/age. Roles come from the server subject allowlist.
  No config means no approval/simulation. Road review also requires OIDC and
  ignores actor-name authority.
- Deterministic, five-row cited verification brief with complete evidence hash,
  graph/query revisions, generator version, source gaps and no cloud inference.
- Defence review + audit and action + audit commit or roll back together.
  Pending-only review, approval-before-assignment, configured owner, owner-only
  acknowledgment, then owner-recorded outcome. No defence email dispatch.
- UI shows drafts, provenance, role gates, assignment/acknowledgment/outcome
  controls. Late draft responses cannot overwrite a newly selected scenario.
  Saved briefs require verified SSO to reopen; no pasted-token/login shortcut.
- Legacy graph tool descriptions now disclose catalogue-only reads and actual
  revisions. Regression assertions caught and repaired malformed property-map
  templates in the BOM/material/chokepoint helpers; unreviewed targets fail closed.

### Validation

- `npm test`: **20 passing** TypeScript regression tests.
- `npm -w @bothy/agent run test:graph`: **6 passing** Python sidecar tests.
- `npm run typecheck`, production web build, and `git diff --check`: passed.
- `npm run lint`: zero errors; the same pre-existing unused `compact` warning.
- Real hardened bridge: concurrent pinned reads across all three graphs;
  arbitrary write/CALL/multi-statement queries rejected; submit endpoint absent.
- Actual Next proxy: 34-row gallium capture, query hash, deterministic brief,
  witness v2, explicit replay and identical-revision diff passed. Unconfigured
  defence/road approval and simulation returned 503, not a demo bypass.
- Signed **test-only** JWT HTTP journey exercised role failures, forged actor/
  evidence fields, duplicate approval, assignment, wrong owner, acknowledgment
  and outcome. Audit-trigger failure rolled the decision back. These are not
  live identity-provider integration tests.
- SQLite close/reopen test retains the reviewed brief, completed action,
  complete evidence and four audit transitions.
- Browser with real graph/API: analyze → five cited draft rows; pinned provenance
  visible; approval/rejection disabled without SSO. At 390px, document width is
  390px. Scenario switching clears old results/briefs; deliberately delayed draft
  responses do not restore stale state or links.
- No live graph writes/simulation, paid inference, external message, deployment,
  submission or remote Git push. Existing user services were not restarted.

### Remaining gates

Real OIDC issuer/subjects exercised against a live identity provider (the session
bridge itself is implemented and tested, but unvalidated against a real IdP);
tenant/private-data sharing and legacy digest-wall privacy; transactional
Postgres road outbox; abandoned-change reclamation and coordination with
administrative graph writers; Nebius eligible model verification plus
budget-approved live inference and model-version binding; bounded Strands
handoff; monitoring/freshness; independently validated buyer data and
operational outcomes. This is a verification workflow, not a certified defence
operations system.
