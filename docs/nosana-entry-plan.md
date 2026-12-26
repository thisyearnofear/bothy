# Nosana entry plan — Decentralize AI Hackathon, Decentralized Compute Track (Round 2)

**Status:** Agent fixes 350d3db (single write) and the warning-attribution fix deployed; all seven receipts verified (`scripts/verify-nosana.mjs`, latest pin). A6108 rerun `a-flood-r-A6108-1798314022756` names the Environment Agency correctly — receipt `6nw_zO6qnh-rVsYmBsFGURBnJzJ9P7Vpnbi03K8mHoc`, block 2,070,724. HackerNoon story submitted for editorial review on 26 Dec (status: in editorial). Contest entry recorded automatically via sponsored tags. Publication and organiser reply pending. Started 26 Dec 2026. **Publish target: 29–30 Dec 2026** (organizer deadline 5 Jan 2027).
Draft article: `docs/nosana-hackernoon-update-draft.md`. Shipped proof-run records are in Phase 0.

Design rules imported from prior post-mortems (see `docs/execution-log.md` neighbours in other
product repos): sponsor compute must be load-bearing, not adjacent; repeated evidence beats one
clean snapshot; benefit before mechanism, limitations below the fold but never removed; publish
early with a visible standalone post; quantify cost/latency publicly.

---

## Phase 0 — Baseline proof run (done 26 Dec 2026)

- Claim confirmed in dashboard: **$70.00 credits**.
- Deployment `bothy-agent` created from the custom flow:
  - App ID: `Hbuyy4otHPgkrXzFE9YfBaFRz835mkYsjuQuTZ5VGt8R`
  - Link: https://deploy.nosana.com/deployments/Hbuyy4otHPgkrXzFE9YfBaFRz835mkYsjuQuTZ5VGt8R
  - Image `ghcr.io/thisyearnofear/bothy-agent:latest` (public, built 2026-11-01), port 8787,
    health check `GET /api/health` expecting 200.
  - Env: `PORT=8787`, `AGENT_HOST=0.0.0.0`, `WEB_ORIGIN=https://bothy.trustfall.xyz`.
    No secrets, no `DATABASE_URL`, no `ARWEAVE_JWK` in the job (public by design).
  - GPU RTX 3060 @ $0.05/h, 1 replica.
- Live results: endpoint 503 "Service Initializing" → **200 `/api/health`** at ~90 s;
  `/api/llm` 200 (Qwen-HF listed, `scripted:true`); `/api/scenarios` 503 (no DB — expected);
  graph bridge unavailable (no sidecar in agent-only image — expected).
- Job list + job stop transactions recorded on the deployment page (Solscan links there).
- Deployment **stopped** after proof: replicas 0/1, balance still $70.00.
- Screenshot (uncropped, contains account email — crop before any public use):
  local temp `nosana-bothy-deployment.png` from the 26 Dec session.

## Phase 1 — Production inference (26 Dec 2026)

- Production `/api/llm` lists `openai` with `qwen/qwen4-35b-a3b-basalt-ada` first, then `qwen-hf`. The configured endpoint is `https://inference.nosana.com/v1`. `scripted:true` advertises a fallback; it does not say which engine handled a request.
- Three returned road assessments used `engine:llm`. In each trace, Strands failed to recognize a completed review, the HF endpoint was paused, then the generic `provider:openai` path completed with that Qwen model and no `engine:fallback`. The risk engine attaches citations; these were not federated `BOTHY_BRIEF_ASSIST` runs or a test of brief citation self-checks. Zetaris is inactive. Keep that original acceptance criterion open.
- Keep credentials server-side, never in the public job, article or repo. For rollback on nuncio, restore the protected pre-change `.env.production.pre-nosana-20261226` backup in `~/bothy/deploy` and recreate the agent with the production Compose configuration. Confirm the provider list and health afterwards.

### Baseline defect and regression check

`tools.ts` persists each `create_human_review` and records only route, confidence and priority in the trace arguments. `strands.ts` looks for `args.causal_chain` there, misses the exit and falls through. `llm.ts` invokes the write tool before `loop.ts` calls it again in `finish`. Nine distinct review IDs appear across three requests; only the three final IDs below are counted. The patch moves persistence into finalization. The network-disabled comparison replayed the same three draft proposals through the SDK against baseline 835112e and the fix with mocked model responses and storage. Review inserts 9 → 3, audit inserts 9 → 3, raw fallback calls 3 → 0; scores and evidence IDs matched. Six agent tests, agent typecheck and lint passed. Preserve historical records. This is not cross-request idempotency.

### Live comparison completed, 26 Dec 2026

Protected source and config backup taken; prior image tagged. Rebuilt only `agent` in the `bothy` Compose project. The running loop source matched the commit, health, graph, scenarios and LLM checks passed. GitHub agent image build passed. CI passed typecheck, tests and web build; the existing reduced-motion visual QA failure on `/watch` and `/watch-mobile` also occurred on baseline 835112e. No web rollout.

One forced LLM run each, frozen at the original scenario instants (UTC): backtest / r-A66 / 2026-02-12T21:30:00.000Z, flood / r-A6108 / 2026-02-12T16:00:00.000Z, live / r-A5094 / 2026-12-26T15:01:41.345Z. Each matched its original score and evidence array. One pending row per pipeline start, one creation audit per scenario in the retest window, zero notifications. All three retained the five phases and successful `engine:strands` provider/model. Each went from three provider attempts to one; these are not inference request counts.

| Route | Pipeline to receipt before | Pipeline to receipt after | Retest HTTP round trip |
|---|---:|---:|---:|
| A66 | 26.975 s | 13.627 s | 16.912 s |
| A6108 | 20.556 s | 11.865 s | 14.096 s |
| A5094 | 19.079 s | 11.654 s | 15.362 s |

Median 20.556 s to 11.865 s, three pairs only. Use the generated receipt timestamp (before upload), since the creation event moved across the insert. `node scripts/verify-nosana.mjs` matched all six and rejected all six edited copies. The three new receipts in block 2,070,612 cost 0.008154534189 AR total. Post-fix links in the article. A6108's new draft misattributes FW1 to the Met Office instead of the Environment Agency. Leave pending and disclose; verify source names against the ledger before operational use.

## Phase 2 — Judge window (running at 26 Dec check)

- [Deployment](https://deploy.nosana.com/deployments/Hbuyy4otHPgkrXzFE9YfBaFRz835mkYsjuQuTZ5VGt8R): RTX 3060, 1/1, **Infinite**, 288h timeout. Dashboard activity scheduled both Extend and List. [Infinite strategy](https://docs.nosana.com/deployments/strategies.html) can replace jobs; the timeout is not a deployment spend cap. **Manually stop 5 Jan 2027 or on earlier acknowledgement**, verify 0/1 and no scheduled replacements, then check settled usage.
- [Health](https://3Wsvd8KswgMQ6qkm7UHV7SgZS6KLJp6rCgjoKKBqc8G3.node.k8s.prd.nos.ci/api/health) and `/api/llm` both returned 200 on 26 Dec. The standalone node lists Qwen-HF and scripted fallback, not production inference. Recheck the URL before publication.
- Dashboard transaction links: [initial list](https://solscan.io/tx/27y925mBtxZoK6jeQXdNvGwAytsAuaDMUx1fgBnF8bkPgrQNvSiKQ1au3sfSV82TtfPbLDAcihFeZeesyHTpwtrW), [initial stop](https://solscan.io/tx/3HaR5xt8WW4RhAt6cSF6FFE1dHNEwCEfSNcz7DvGXwZMJYA5jC8SpPNVbwZDA95xtDKbs34neBbjCDfk9wNUeEU2), [restart list](https://solscan.io/tx/128sBeYhW5gxU9syssTEy4YVy1B1G9TmkFyEk3C4Vnsf9vEN254RgBn1oF2NpDXcMUcnDdavTcFdnw75G81psPyz).

## Phase 3 — Baseline evidence pack (26 Dec 2026, UTC)

| Returned assessment | Trace window | Elapsed | Inference / refund entries |
|---|---|---:|---:|
| [A66](https://bothy.trustfall.xyz/api/assessments/a-backtest-r-A66-1798297275461) | 15:00:48.711–15:01:15.523 | 26.812 s | 14 / 14 |
| [A6108](https://bothy.trustfall.xyz/api/assessments/a-flood-r-A6108-1798297298709) | 15:01:18.373–15:01:38.768 | 20.395 s | 12 / 12 |
| [A5094](https://bothy.trustfall.xyz/api/assessments/a-live-r-A5094-1798297321492) | 15:01:42.634–15:02:01.549 | 18.915 s | 12 / 12 |

- Timing: original response trace, `pipeline:start` to final `create_human_review`, not a single model call. Stored GET traces omit the final post-save event. Counts are dashboard rows within those windows at whole-second precision, not request IDs, tokens or net charges.
- Recomputed SHA-256 over `canonicalJSON(assessmentAnchorPayload(record))` from each public assessment. All matched the corresponding decoded `https://arweave.net/tx/<txId>/data` receipt. All three confirmed in block 2,070,591. Case and receipt links are in the draft. All three cases passed in-browser Verify on recheck. Run node scripts/verify-nosana.mjs with Node 22.18+ to compare the pinned transactions and reject the one-character edits. The digest excludes the tool trace and mutable approval state.
- Nosana `/v1/models`: $0.02 input / $0.35 output per million tokens. `GET /credits/llm/usage` and `/credits/balance` returned 403 (missing `credits:read`). Obtain an owner usage export if exact totals are needed; don't expand the runtime key's scope. The dashboard showed $69.46 in credits, $0.52 reserved, $0.01 monthly spend. Do not infer per-run cost from rounded balances.

## Phase 4 — Judge demo

Local 82-second captioned walkthrough: videos/bothy-nosana.mp4 (gitignored). Uses real A66 baseline browser captures and recorded verification results, plus the post-fix production retest timings; the before/after write comparison is explicitly an isolated replay. The [unlisted YouTube walkthrough](https://youtu.be/X6KwesEXXdk) and 0:50 retest deep link are in the draft. The preview renders links rather than an inline player.

## Phase 5 — Publish and notify (target 29–30 Dec)

1. Review the article in the author's own words, keep the AI disclosure, retain [AI-Assisted](https://hackernoon.com/every-emoji-credibility-indicator-on-hackernoon-explained), and check all links including the verifier on the public branch. The cover, two captioned figures, original story setting and AI-assisted disclosure are saved. The six saved tags include `ai-inference` and `gpu-marketplace`. Do not treat contest registration as editorial acceptance. Confirm the manual stop owner. The 5 Jan milestone is the organizer update, not the overall Round 2 close.
2. Once the author adds their job title and company, confirm the final story and submit for editorial review. [Nosana requires at least one sponsored tag](https://hackernoon.com/claim-your-%2470-nosana-gpu-credits-for-the-decentralize-ai-hackathon); `ai-inference` qualifies.
3. After publication and approval reply in Sidra's original thread with the article URL, App ID and deployment link. Log URL and date in `docs/execution-log.md`. Don't send a draft URL or imply that an editorial submission has been published.

**Proposed reply, pending public article URL:**

> Hi Sidra, here's Bothy's Decentralized Compute Track update. We ran three road-risk scenarios with Nosana Inference and verified all three receipts on Arweave. The runs exposed a duplicate-review bug. After the fix we reran the same scenarios on Nosana. Each produced one pending review instead of three. All six returned cases now have independently checked receipts. The article includes the walkthrough and the public cases.
>
> Article: [insert published HackerNoon URL]
>
> Nosana App ID: `Hbuyy4otHPgkrXzFE9YfBaFRz835mkYsjuQuTZ5VGt8R` — [deployment](https://deploy.nosana.com/deployments/Hbuyy4otHPgkrXzFE9YfBaFRz835mkYsjuQuTZ5VGt8R)
>
> Thanks for the credits and the opportunity!

### Why this story

- [Round 1 results](https://hackernoon.com/decentralize-ai-hackathon-first-round-winners-announced) and [Nosana judge interview](https://hackernoon.com/judge-spotlight-sjoerd-dijkstra-co-founder-of-nosana-on-powering-ai-with-decentralized-compute): demonstrate a concrete user need and distinguish inference from hosting.
- [Run-Fi](https://hackernoon.com/what-a-payment-protocol-bug-taught-me-about-reconciliation-at-scale) starts from an observable failure. [zkzkAgent](https://hackernoon.com/my-4-gb-laptop-cant-run-a-27b-model-nosana-ran-it-for-under-a-cent-per-task) publishes explicit pass criteria. Bothy's test is whether retries create extra work for the officer.
- [Proof-of-Assay](https://hackernoon.com/moving-proof-of-assays-explanation-layer-to-nosana-with-ollama-and-qwen25) already separates rules from narration. Our distinctive result is that a valid receipt can coexist with duplicate human handoffs, and the defect can be replayed without buying inference.

## Credit guardrails

- One replica at $0.05/h for 288 hours would cost $14.40 at a constant rate, not a guaranteed maximum. Check daily and before publishing. Stop early if spend exceeds $15 before publication or the rate exceeds $0.15/h. Account for reservations separately.
- Do not assume the Infinite deployment will stop on 7 Jan. Keep the 5 Jan manual stop in Phase 2 unless a non-renewing strategy is confirmed.
- Recheck model availability before publication; a configured provider is not proof of a successful run.
