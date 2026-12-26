# Roadmap

## Current priorities: defence product, October 2026

The [product vision](product-vision.md) supersedes the historical backlog below.
Build one programme-impact workflow for a European defence-prime supply-chain
analyst. Preserve roads/floods as reference demos, not competing priorities.

| Phase | Deliverable | Acceptance gate |
|---|---|---|
| 0: focus + correctness | Dedicated `/defense`, accurate catalogue/replay/export contracts, server-captured unapproved witness evidence, approval-before-email safeguards, opt-in Nebius configuration | Targeted regression tests, typecheck, lint, build, isolated API/browser smoke; no reset or external send |
| 1: trustworthy decisions | Authenticated roles, pending-only transactional review + audit, pinned graph/query/model versions, request-isolated sidecar and enforced read-only/simulation boundaries | Wrong-role, duplicate approval, concurrent replay/simulation, tampered-evidence, and rejected-dispatch tests |
| 2: complete defence journey | Gallium disruption → exposure → cited programme brief → authorized review → owned action → acknowledgment/outcome | One end-to-end, buyer-readable workflow; no unrelated road/munition tool calls |
| 3: Nebius proof | NVIDIA model verified in Nebius catalogue; bounded tool loop and provider timeout; actual connected-mode inference | Measured evidence completeness/invalid claims/latency vs scripted baseline; demonstrate safe fallback and disclose egress |
| 4: operational pilot | Agreed real-data reference set, freshness worker, deduplication, retries, private sharing | Two-week pilot acceptance criteria from product vision; buyer-approved data handling |

Phase 0 is the first implementation slice, not production certification.
**Phase 0 is locally implemented and validated**; see
[execution-log.md](execution-log.md) for exact checks and limitations.
**Phases 1/2 foundations are implemented:** isolated catalogue-only/pinned graph
reads, fail-closed OIDC bearer verifier, transactional defence review/audit, and
a deterministic cited brief → assigned verification → acknowledgment → recorded
outcome path. A browser SSO session bridge (authorization code + PKCE, encrypted
HttpOnly cookie, server-side bearer forwarding) is also implemented and tested in
the web app. They are **not complete operational gates**: the bridge has never
been exercised against a real buyer identity provider, and road audit/outbox
transactions, abandoned-change reclamation, customer privacy, and live
model-version binding remain outstanding.
Remaining limitations must stay visible. Do not ship a new identity system,
remote deployment, or paid integration without the relevant configuration and
authorization.

### Workspace follow-up: 3 October 2026

Implemented catalogue recovery, a captured-name gallium summary, brief-first
layout, clickable citation inspection, typed recovery, and synthetic-demo
creator/owner/reviewer case access. See [slice one](defense-workspace-slice-one.md)
and [slice two](defense-workspace-slice-two.md) for verification.

A subsequent domain/continuity slice adds an access-scoped saved-case collection,
configured-owner selection, and a retained-evidence reopen view. Flood remains a
seeded replay within the separate watch experience; [domain workspaces](domain-workspaces.md)
records its discovery criteria and proposed protective-action journey.

A subsequent domain/continuity slice adds an access-scoped saved-case collection,
configured-owner selection, and a retained-evidence reopen view. Flood remains a
seeded replay within the separate watch experience; [domain workspaces](domain-workspaces.md)
records its discovery criteria and proposed protective-action journey.

Focused review/assignment/current-owner work views, independently reviewed parent-linked
revisions, and audited reviewer finding reassessment are now implemented. A guided
synthetic exercise is available at `/defense?mode=onboarding` ([sample onboarding](defence-prime-sample-onboarding.md)),
and a [flood operator validation brief](flood-operator-validation-brief.md) is prepared.
Provider display-name directory, cursor pagination, customer tenancy, committed
browser coverage, and real buyer identity/data validation remain outstanding. These changes do not complete the operational Phase 1/2 gates.

The bounded `gallium-chain` explanation is live-tested against the local starter
at `fa702a0364247caf`, returning ten sampled synthetic paths. The final material
segment is bounded connectivity, not returned intermediate nodes. A disposable
local OIDC browser journey through approval, assignment, separate owner login,
acknowledgment/outcome and audit is verified. This does not validate buyer identity,
real procurement data or production readiness. See [local rehearsal](demo-sso-rehearsal.md).
Deck HTML and screenshots exist; final PDF/video remain pending.

### Submission gates

- **EDTH first:** one scenario, native graph versioning, readable evidence,
  rehearsal with graph available and unavailable, accurate weekend bright line.
  The [submission pack](edth-submission-pack.md) contains pitch/deck guidance and
  an evidence ledger. Current event deadline/channel/build window are unconfirmed:
  the retrieved London listing shows completed June dates, while the October
  Defence Tech Days hackathon link returns page-not-found. Confirm organizer
  instructions before treating any Sunday deadline as current.
- **Nebius next:** current official rules, an exercised eligible NVIDIA model
  on Nebius, reproducible setup, public demo/video, and a dated delta log.
  The repo records a 30 October 2026 deadline; re-check before submission.
- Neither a signup count, a witness download, nor synthetic query latency is
  evidence of customer traction or operational effectiveness.

## Historical August 2026 roadmap

Post-hackathon direction, decided Aug 2026. The hackathon proved the core
thesis — fragmented weak signals → cited, timeline-shaped evidence → a
human-approved intervention. Everything below preserves the two product
invariants: **reports, not media** (every source lands as a timestamped
`SignalEvent` with a named source and signed contribution — see the intake
contract in [architecture.md](architecture.md)), and **the agent drafts, a
human approves**.

> **Status (this revision):** priorities 1–3 are implemented and a cross-app
> design/UX pass has tightened the scrubber, approval gate, recovery states, and
> landing/watch-room flows against the locked design language; the flood
> watch-room browser smoke is still pending a DB-backed run (`npm run seed`
> against the tunnel, then `/watch?case=flood`). The candidates backlog is now
> scored against the intake filter below, so a new source earns its place by
> moving the score earlier or converting a claim into an observation — not by
> novelty.

## Priorities, in order

### 1. Reliability of the live LLM path ✅

The scripted brain is the failsafe, but the LLM brain is the variable. Before
any new source: exercise the full provider chain end-to-end under realistic
conditions (429s, timeouts, dead endpoints) and rehearse the scripted
fallback so a degraded demo is a *boring* failure, not a visible one.

**Implemented:**

- `GET /api/llm/health` probes every configured provider with a 1-token chat
  and reports a structured outcome per provider (`ok | rate-limited | timeout |
  http-error | network-error`), the first provider that responded, and whether
  the scripted fallback is engaged. It never throws — a dead provider is a
  reported row, not a 500.
- `POST /api/scenario/:id/assess` and `/assess/stream` accept
  `rehearseFallback: true`, which forces `engine: "llm"`, skips the provider
  chain, and runs the scripted brain with a marked trace entry — so the
  failsafe is visibly exercised even when every provider is up.
- The watch room surfaces both via a **Reliability** panel (live desk only):
  *Probe chain* hits the health endpoint; *Rehearse fallback* runs the
  failsafe assessment and shows its trace.

### 2. Prove the generalization claim ✅

The README claims the pipeline generalizes to floods and other time-evolving
weak-signal problems. Demonstrate it cheaply: an Environment Agency
river-gauge flood scenario (free API, perfectly report-shaped, drops into the
same `SignalEvent` contract). One "same ledger, different wedge" scenario
converts a claim into evidence.

**Implemented:** a `flood` scenario (Eden Valley) with three flood-prone routes.
River-gauge readings land as `forecast` events (`levelM`, `trend`), the flood
warning as a `warning` event, and road closures as `road` events — the same
four `EventKind`s the winter wedge uses. The risk engine scores a river level
above the 2.0m flood threshold on flood-prone routes before any closure is
reported. The watch room opens it as a third case ("generalization proof") and
the intake legend names the EA river gauge as the new wedge. No new event kind,
no new tool, no new contract — one new scenario.

### 3. First new signal: traffic speed / congestion drop ✅

DfT sensor data (or a TomTom/HERE-style free tier). Chosen because it is the
only candidate that moves the score **earlier**: speeds collapse on a pass
before anyone files a closure, adding a genuinely new timeline beat
("speeds fell at 18:40; closure reported 23:40") and sharpening the lead-time
story in the A66 backtest.

**Implemented:** a `traffic` `EventKind` with a `speedKph` / `dropPct` /
`normalKph` payload. The risk engine adds a `TRAFFIC_WEIGHT` contribution
(0.16 × exposure, scaled by drop depth) that fires at ≥40% speed collapse —
weighted lighter than a closure so it sharpens the lead-time story rather than
replacing the sourced report. A new read-only `get_traffic_speed` tool serves
both brains; the scripted brain calls it after road disruptions. The A66
backtest now carries a traffic beat at 18:40 (70% drop) ~5h before the reported
23:40 closure. The intake legend lists `traffic` in the score.

### Post-deadline follow-ups — Nosana duplicate-write incident, 26 Dec 2026

Two items surfaced by the incident and its same-day production retest (see
[execution-log.md](execution-log.md)). Both are post-deadline and unscheduled.

- **Review-queue lineage.** The duplicate-write incident showed the queue
  cannot express relationships between drafts of one assessment: three rows of
  a single run sat side by side as independent pending items. Add a
  superseded/withdrawn state linking duplicate drafts, with revision history on
  the case page.
- **Warning-source attribution.** The retest A6108 draft misattributed flood
  warning FW1 to the Met Office instead of the Environment Agency. **Done
  26 Dec:** `get_weather_warning` names each warning's issuing source, tool
  descriptions are issuer-neutral, and `finish()` flags any draft issuer with
  no supporting ledger source via `verify:attribution` in the tool trace —
  the draft itself is never rewritten. Deployed and proven: the A6108 rerun
  (`a-flood-r-A6108-1798314022756`, receipt block 2,070,724) names the
  Environment Agency correctly.

## Intake filter (the rubric every candidate is scored against)

A new source enters the ledger only if it clears these four criteria. Each is
scored 0–2; a candidate needs ≥5 to be worth building, and must not duplicate an
existing source's timeline beat.

| Criterion | 0 | 1 | 2 |
|---|---|---|---|
| **New timeline beat** | Echoes an existing source | Adds a corroborating beat | Adds a beat no source has (moves the score earlier) |
| **Report-shaped data** | Media / firehose / waveform | Structured but lossy | Timestamped, named-source, citable report |
| **Real free data now** | Paid / no API | Free tier, gated | Free, public, no key |
| **Corroborates-or-precedes** (not echoes) | Echoes | Corroborates | Precedes existing sources |

### Candidates backlog

Scored against the intake filter above.

| Signal | Beat | Shape | Data | Corrob. | **Total** | Why | Caveat |
|---|---|---|---|---|---|---|---|
| **Traffic speed / congestion** (§3, done) | 2 | 2 | 2 | 2 | **8** | Only candidate that moves the score earlier | — |
| Gritting / highway fleet telemetry | 2 | 2 | 1 | 2 | **7** | Turns an operator *claim* ("gritter dispatched") into an *observation* | Coverage is patchy council-by-council |
| School / workplace closure feeds | 1 | 2 | 2 | 1 | **6** | Timestamped institutional corroboration that the network is failing | Late-ish signal; cheap to add |
| Wind-driven power outages (SSEN/SPEN) | 1 | 2 | 1 | 2 | **6** | Exposure-severity proxy; pairs with the icing term | Utility API access varies |
| Mountain-rescue (BMT/MRT) callout logs | 1 | 2 | 1 | 1 | **5** | Strong SAR-challenge flavor | Sparse/irregular; historical-pattern evidence, not live signal |
| Drone reports | 2 | 1 | 0 | 2 | **5** | Verified *observed* road state; strongest single citation the ledger can hold | Storms that trigger Bothy ground most UAVs — useful before/after the peak, not at it; plus airspace/GDPR/chain-of-custody overhead. Must enter as a signed report, never footage |
| Traffic cams, social, radio | 0 | 0 | 2 | 0 | **2** | — | Media/firehose, not reports. Excluded by the intake contract; do not reopen without a verification story |

## Explicit non-goals

- **Drone/swarm autonomy** (drones or agents acting on assessments): breaks the
  single-exit-point, human-approved invariant — the product's whole thesis.
- **A sixth scored source for its own sake**: synthesis is already proven with
  four (now five, with traffic); new sources must earn their place by moving
  the score earlier or converting claims into observations.
