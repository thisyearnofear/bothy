# Architecture

## October 2026 direction and implementation boundary

See [product-vision.md](product-vision.md) for the defence-first product and
[roadmap.md](roadmap.md) for its delivery gates. The existing road assessment
path uses Postgres/PostGIS; the defence graph path uses the Python/TuringDB
sidecar and local SQLite artifacts. They are not yet one fused decision loop.

The first slice introduces an independent `/defense` surface and server-captured
graph result snapshots. Witness export references a captured run, not
browser-supplied rows. It records scenario, graph, Cypher, retrieval time,
result count, and source boundary, explicitly as **unapproved analysis**.
Reads now resolve HEAD to a concrete graph revision before execution and retain
that revision plus a SHA-256 query hash. Legacy unpinned runs cannot become briefs.
The sidecar creates a separate JSON client per request, closes its transport,
and accepts exact catalogue queries only. Arbitrary Cypher and separate public
change/submit endpoints are disabled. One authenticated simulation request owns
its lifecycle and never submits. Daemon-side abandoned-change reclamation and
coordination with independent administrative graph writers remain open gates.

`defense.ts` generates row-cited deterministic verification briefs and binds
the complete run hash, graph/query revisions, and generator version. Review,
action transitions, and audit append commit in one SQLite transaction. Review is
pending-only; assignment requires approval; only the verified assigned owner may
acknowledge and complete the action. This workflow records a verification step,
not an operational intervention or automatically dispatched notification.

Synthetic-demo briefs record a verified creator when supplied. A shared case
access check protects brief/evidence/audit reads and transactional transitions:
creator analysts, assigned action owners, and reviewers of the synthetic demo
collection are allowed. Legacy records have no inferred creator; unknown scopes
fail closed. This policy does not establish customer tenancy. Bounded case pages
apply the same scope in SQL and return summary metadata only. Additive expression
indexes cover serialized creator, assigned owner, and creation-time fields;
existing evidence/audits are not rewritten. A reviewer-only endpoint exposes
configured eligible owner subjects, not a provider directory. Saved cases have a
retained-evidence view independent of the graph service. See [domain workspaces](domain-workspaces.md)
for the shared case contract and distinct defence/flood journeys. Finite list
filters apply stage constraints without widening authority. Linked revisions
validate the parent capture and a distinct same-question capture, then create
a pending child and its audit in one transaction; parent decisions and actions
remain untouched. Revision branches are allowed and do not imply supersession.

The workspace puts an evidence-bounded gallium summary and brief before exports.
Citation inspection fetches hash-checked stored evidence, validates its identity,
and focuses the selected row. Status-bearing API errors support session recovery
and conflict reloads while retaining typed notes in component memory.

`auth.ts` verifies OIDC API access-token signatures, issuer, audience, and time
claims via `jose`; only RS256/ES256 are enabled. Roles are an explicit server-side
subject allowlist, not claims accepted from the browser. Missing/invalid config
disables review/simulation. The browser SSO login/session bridge is implemented in
the web app as a backend-for-frontend (`app/api/auth/*` + `app/api/defense/*`,
see `ops.md`): authorization code + PKCE, an encrypted HttpOnly session cookie,
and server-side forwarding of `Authorization: Bearer …`. The agent still receives
only a bearer token and never a cookie, and no password system or pasted-token UI
exists. A disposable local `oidc-provider` instance has now browser-rehearsed
code/PKCE exchange, live graph capture, review/assignment, separate owner login,
acknowledgment/outcome, and persisted audit. No buyer identity provider has been
validated. The agent's HTTP exception requires both explicit local-demo opt-in
and development mode with loopback URLs; production remains HTTPS-only.
Optional RFC 8707 resource indicators support providers requiring a resource
parameter. See [demo-sso-rehearsal.md](demo-sso-rehearsal.md).

Email queueing and sending require approved assessments; legacy queued pending
drafts are excluded at the sender. Road approvals also require a verified OIDC
reviewer, but the legacy Postgres decision + audit + queue is not transactional.
Its outbox, private customer-data sharing, and background monitoring remain gates.

Nebius configuration is server-only and opt-in. It is connected cloud inference,
not DIL/offline inference. No eligible model or successful live call is claimed
until the configured NVIDIA model is verified and exercised.

## Current topology (defence path)

```
Browser
  └─ Next.js :3001
       ├─ /api/auth/{login,callback,logout}   authorization code + PKCE → encrypted HttpOnly session
       ├─ /api/defense/*                       allowlisted method/path/body proxy, adds Bearer token
       └─ /api/*                               plain rewrite
                    │
             Express agent :8787
             ├─ /api/defense/*   brief generation, review/assignment/outcome, transactional audit → SQLite
             ├─ /api/graph/*     reviewed-read allowlist, HEAD→pinned revision, capture
             └─ /api/loop/*      digest subscribe/notify
                    │
             Python sidecar :6777  (per-request JSON client, exact catalogue queries only)
                    │
             TuringDB :6677        versioned graph store; supply_chain_deep, logistics_risk, power_plants
```

Postgres/PostGIS is used only by the older road/flood catalogue and is not on the
defence path — see the caveat in [proof-no-self-approval.md](proof-no-self-approval.md)
about the unauthenticated legacy route that still assumes it is reachable.

Case state lives in `apps/agent/data/bothy-loop.db` (SQLite). The graph stores in
`graphs/` are runtime data and are not in Git. Deployment modes, the identity
federation seam, and the gap register are in
[deployment-design.md](deployment-design.md); the surfaces a user actually sees
are tabulated in the [README](../README.md).

## Historical road-assessment architecture

This is the deep dive. For the two-line pitch see the [README](../README.md);
for rationale see [decisions.md](decisions.md); for the original challenge
framing see [alignment.md](alignment.md).

### Topology (as it was)

```
Browser (Next.js :3000) ──/api/*──> agent API (Express :8787) ──> Postgres + PostGIS
                                       │
                                       └─ tool-calling loop (scripted | LLM provider chain)
```

The web app **proxies** `/api/*` to the agent via a Next.js rewrite
(`next.config.ts`), so there's no CORS and no credentials in the browser. In this
path all agent state lives in Postgres; the defence path keeps its case state in
SQLite, as above.

## Repository layout

| path | responsibility |
|------|----------------|
| `apps/agent/src/server.ts` | Express API (routes below) |
| `apps/agent/src/agent/loop.ts` | the hand-rolled 5-phase loop |
| `apps/agent/src/agent/tools.ts` | the narrow, auditable read tools + `ReviewSchema` |
| `apps/agent/src/agent/scripted.ts` / `llm.ts` / `strands.ts` / `attribution.ts` | swappable "brains" + the issuer-attribution guard |
| `apps/agent/src/engine/risk.ts` | deterministic risk score engine + timeline |
| `apps/agent/src/engine/seedData.ts` | demo scenarios (live + backtest) |
| `apps/agent/src/repo.ts` | data-access layer (map rows → domain types) |
| `apps/agent/src/seed.ts` | idempotent DB bootstrap + risk snapshot build |
| `apps/agent/src/schema.sql` | PostGIS schema + cosine helper |
| `packages/shared/src/{types,lib}.ts` | domain types + helpers (relative-imported) |

## Functions: schematic

```ts
// loop = detect → retrieve → reason → recommend → act
runAssessment({ scenario, routeId?, at, engine })
  → loads scenario data, picks the (requested | highest-risk) route
  → makes a ToolSet bound to { scenario, now, route, ...trace }
  → brain (scripted | LLM) gathers evidence and returns a validated draft
  → act: finish() in loop.ts persists one pending Assessment + one audit row
  → returns the Assessment (causal chain, evidence, draft, trace)
```

## The tools (narrow + read-only)

| tool | side effect | purpose |
|------|-------------|---------|
| `get_live_weather_snapshot` | read | latest operator-persisted Open-Meteo context; non-evidentiary and score-neutral |
| `get_weather_warning` | read | active weather warnings; each line names its issuing source |
| `get_road_disruptions` | read | closures / disrupts / plough status |
| `search_incidents` | read | route / hazard / geo filter → semantic rank |
| `get_route_characteristics` | read | gradient, exposure, ploughing, actors |
| `get_traffic_speed` | read | traffic-speed / congestion drop (roadmap §3 — a new timeline beat that precedes closures) |
| `get_blast_radius` | read | pinned catalogue-only exposure read (defence track) |
| `replay_at` | read | time-travel catalogue read at a past commit (defence track) |
| `draft_public_warning` | read | template draft from engine score |
| `create_human_review` | none — validated proposal | the model's only exit: validates input against `ReviewSchema` and returns a proposal; never writes |

No open browsing, provider fetch, or autonomous send occurs during assessment.
`get_live_weather_snapshot` reads a frozen database snapshot only.
`create_human_review` is the model's **only** exit point, but calling it writes
nothing: it validates the input against `ReviewSchema` and returns a proposal.
Persistence is centralised in `finish()` in `apps/agent/src/agent/loop.ts`,
which writes exactly one pending assessment and one audit entry per completed
assessment; a failed provider attempt discards its proposal with it.
Before persisting, `finish()` also runs the attribution guard
(`attribution.ts`): any warning issuer named in the draft or causal chain
with no supporting source in the evidence ledger is flagged
`verify:attribution` in the tool trace — surfaced to the reviewer, never
rewritten. Notifications are queued only after human approval.

## Brains

- **scripted** — deterministic; runs the read-tools in a fixed order, builds the
  causal chain verbatim from engine citations, derives confidence/priority from
  label+sources. Zero API key, repeatable demo, and a live-demo failsafe.
- **llm** — **Strands-first**: the Strands Agents SDK
  (`apps/agent/src/agent/strands.ts`) drives an **OpenAI-compatible provider
  chain** (`apps/agent/src/agent/providers.ts`); a turn that yields no valid
  review proposal falls back to the raw provider chain
  (`apps/agent/src/agent/llm.ts`), then to **scripted**. Providers are tried in priority order
  (`BOTHY_LLM_PROVIDERS`): a free public Qwen HF endpoint → optional Venice AI /
  OpenRouter / any OpenAI-compatible URL / local Ollama. Venice is a separate,
  server-only opt-in: its key is read only from `VENICE_API_KEY` in the ignored
  runtime environment and is never sent to the browser. `SYSTEM_PROMPT` pins the
  5-phase pipeline + "use ONLY these tools" + "finish with
  create_human_review". Every provider is **rate-limited** (token bucket),
  **cached** (short TTL), timed out, and retried once on 429/`Retry-After`; a
  provider that fails falls through to the next, then to **scripted**. The full
  chain result (reasoning, causal chain, draft) is written to the audit trail.

## Risk engine

Deterministic, fully decomposable — every contribution is an `EvidenceCitation`:

```
base 0.08
+ active warnings (level × exposure × matched-hazard weight)
+ forecast snow (on snow-exposed routes) and sub-zero icing
+ road closure / disruption / report   − plough-complete
+ recent incident on route (≤ 6h)
+ historical incident pattern (route + hazard match)
→ clamp [0, 0.97]
```

`buildTimeline()` snapshots every route every 30 min across a scenario → powers
the front-end **confidence timeline** (risk as a story over time, not a number).

## Intake contract

Bothy ingests **reports**, not media. Whatever the origin (duty feed, forecast
API, news desk, river gauge, traffic sensor), a source only moves a score
after it is a timestamped `SignalEvent` of kind
`warning | forecast | road | incident | traffic` with a named `source` and a
signed `contribution`. The watch room Intake legend, citation ledger, and
live-weather row make this visible.

Three clocks:

| clock | what it is | in the score? |
|---|---|---|
| **Authored case tape** | Seeded `signal_events` for Lake District and A66 precursors | yes — rewindable citations |
| **Operator-fetched API** | Open-Meteo, persisted on Refresh, read only from Postgres | **no** — frozen context |
| **Reported news** | ITV A66 closure / reopening, after the hatch | **no** — sourced outcome, not agent evidence |

Assessment never fetches a provider. Live weather is an operator act; the case
is a frozen ledger. Audio, radio, and social are **not in this build**. They
would enter the same ledger as reports (kind + source + clock) or not enter at
all — never as a waveform, crawl, or firehose in the score.

## Scenarios

| id | horizon | note |
|----|---------|------|
| `live` | today 14:30 | synthetic winter day, real signal shapes |
| `backtest` | 12-13 Feb 2026 · 21:30 | illustrative replay based on a reported A66 closure; the post-horizon marker is hidden from the agent |
| `flood` | 12 Feb 2026 · 16:00 | roadmap §2 generalization proof — Environment Agency river-gauge flood scenario; same `SignalEvent` contract, different wedge |

The backtest applies modeled pre-closure signals, then reveals a sourced A66
snow closure beyond the horizon. Its timestamps, inputs, and computed lead time
are illustrative demo data—not retrospective model validation. See the source
and evidence boundary in [dashboard.md](dashboard.md#backtest-evidence-boundary).

## API

| method | path |
|--------|------|
| GET | `/api/scenarios` |
| GET | `/api/scenario/:id` |
| GET | `/api/scenario/:id/risk?at=` |
| GET | `/api/scenario/:id/route/:rid/timeline` |
| GET | `/api/scenario/live/live-weather` — latest persisted Open-Meteo snapshot only; never fetches on read or serves backtests |
| POST | `/api/scenario/live/live-weather/refresh` — operator-triggered fetch, provenance persistence, and audit entry; returns `503` and retains the last good snapshot if every provider request falls back |
| POST | `/api/scenario/:id/assess` |
| POST | `/api/assessments/:id/decision` |
| GET | `/api/scenario/:id/assessments` · `/api/scenario/:id/audit` |
| GET | `/api/assessments/:id` — one assessment + its notification ledger (feed for shareable `/case/:id`) |
| POST | `/api/subscriptions` — watch-my-road signup `{ routeId, email, scenario }`, idempotent, returns subscriber count |
| GET | `/api/subscriptions?scenario=&routeId=` — list + `count` (put the live count in the demo) |
| POST | `/api/digest/send` — deliver queued `HIGH/ELEVATED` digests (Resend, or log-only; `x-digest-token` optional) |
| GET | `/api/health` |

> UI contract: the watch room reads posture at the **scrub cursor** —
> `awake` when any corridor is `ELEVATED/HIGH` — and the shareable
> `/case/:id` page reads it from **its own assessment's label**. Same words,
> same breath, both surfaces (see [design.md](design.md) § "Room posture").
| GET | `/api/llm` |
| GET | `/api/llm/health` — roadmap §1: probes every configured provider end-to-end and reports whether the scripted fallback is engaged; never throws |

## Env vars (see `.env.example`)

**Core**

| var | default | purpose |
|-----|---------|---------|
| `DATABASE_URL` | `postgres://…@localhost:5433/bothy` — via SSH tunnel (see [ops.md](ops.md)) | agent DB |
| `PORT` | `8787` | agent API |
| `AGENT_URL` | `http://localhost:8787` | web → agent proxy target |
| `WEB_ORIGIN` | `http://localhost:8477` | browser origin allowed to call the agent directly |
| `OPEN_METEO_BASE_URL` | `https://api.open-meteo.com/v1/forecast` | no-key live-weather context provider; server-side only |

**LLM provider chain**

| var | default | purpose |
|-----|---------|---------|
| `BOTHY_LLM_PROVIDERS` | `qwen-hf,venice,openrouter,openai,ollama` | provider priority order |
| `BOTHY_LLM_MAX_TOKENS` | `1500` | max output tokens |
| `BOTHY_LLM_TIMEOUT` | `25000` | generic per-provider request timeout (ms) |
| `QWEN_HF_URL` / `QWEN_HF_MODEL` | free HF endpoint / `Qwen/Qwen3.8-27B` | Qwen3.8-27B (no key) |
| `QWEN_REASONING` | `low` | thinking level `none\|low\|medium\|high\|xhigh` |
| `VENICE_API_KEY` | — | Venice AI inference key; server-only and never committed |
| `VENICE_BASE_URL` / `VENICE_MODEL` | `https://api.venice.ai/api/v1` / `venice-uncensored` | optional Venice OpenAI-compatible endpoint |
| `VENICE_TIMEOUT` / `VENICE_RPM` / `VENICE_BURST` | `60000` / `20` / `6` | optional Venice request budget overrides |
| `OPENROUTER_API_KEY` / `OPENROUTER_MODEL` | — | OpenRouter free tier (optional) |
| `OPENAI_BASE_URL` / `OPENAI_API_KEY` / `OPENAI_MODEL` | — | any OpenAI-compatible endpoint (optional) |
| `OLLAMA_BASE_URL` / `OLLAMA_MODEL` | — | local Ollama (optional) |

The chain reports its configured providers via `GET /api/llm` and records each
provider attempt (and failure reason) in the assessment `toolTrace`.