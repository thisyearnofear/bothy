# Nosana entry plan — Decentralize AI Hackathon, Decentralized Compute Track (Round 2)

**Status:** in progress. Started 26 Dec 2026. **Publish target: 29–30 Dec 2026** (organizer deadline 5 Jan 2027).
Draft article: `docs/nosana-hackernoon-update-draft.md`. Shipped proof-run records are in Phase 0.

Design rules imported from prior post-mortems (see `docs/execution-log.md` neighbours in other
product repos): sponsor compute must be load-bearing, not adjacent; repeated evidence beats one
clean snapshot; benefit before mechanism, limitations below the fold but never removed; publish
early with a visible standalone post; quantify cost/latency publicly.

---

## Phase 0 — Baseline proof run (done 26 Dec 2026)

- Claim confirmed in dashboard: **$70.00 credits** (account papaandthejimjams@gmail.com).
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

## Phase 1 — Make Nosana compute load-bearing (LLM Inference API as prod provider)

Goal: Nosana GPUs serve the model that drafts brief claims in production — sponsor compute in
the core loop, deterministic citation checks unchanged (`BOTHY_BRIEF_ASSIST=llm` drafts text;
citations stay deterministic, per `docs/`/`apps/agent` wiring).

### 1.1 User step — create the API key (only step only the user can do)
1. In deploy.nosana.com → Developers, create an API key (`nos_…`). Treat it as a password:
   never paste it into chat, git, HackerNoon, or `nosana.json`.
2. On nuncio, back up and edit the live env (protected editor, file stays mode 600):
   ```bash
   ssh nuncio-vultr
   cd ~/bothy/deploy
   cp -a .env.production .env.production.pre-nosana-20261226
   # edit .env.production:
   #   OPENAI_BASE_URL=https://inference.nosana.com/v1
   #   OPENAI_API_KEY = <paste the new key here>
   #   OPENAI_MODEL=<model-id from step 1.2>
   #   BOTHY_BRIEF_ASSIST=llm
   ```
3. Tell the agent "key in" — values are never printed back.

### 1.2 Pick a model (agent, after key is in)
```bash
ssh nuncio-vultr 'cd ~/bothy/deploy && curl -s https://inference.nosana.com/v1/models \
  -H "Authorization: Bearer $(grep ^OPENAI_API_KEY= .env.production | cut -d= -f2-)"'
```
Choose a currently-available chat model with sane per-token pricing (response includes
`pricing` per token); record model id + pricing in the evidence table (Phase 3), not the key.
Note: models appear/disappear with GPU availability — if the chosen id later 404s, the
provider chain falls through to Qwen-HF → scripted; re-pick from the live list.

### 1.3 Roll out (agent)
```bash
ssh nuncio-vultr 'cd ~/bothy/deploy && docker compose -p bothy -f docker-compose.prod.yml \
  --env-file .env.production up -d --build agent'
curl -fsS https://bothy.trustfall.xyz/api/health
curl -fsS https://bothy.trustfall.xyz/api/llm   # must list the Nosana-backed openai provider
```

### 1.4 Acceptance — repeated evidence, not one run
- Run ≥3 prod assessments end-to-end (Analyze → cited brief, e.g. gallium-exposure scenario +
  anonymous preview), with brief-assist drafting on.
- For each: citation self-check passes, draft text is model-generated (not scripted fallback —
  confirm via agent logs/provider traces, never by guessing).
- Pull Nosana usage totals (numbers only, no key):
  `curl -s "https://api.nosana.com/credits/llm/usage?limit=20" -H "Authorization: Bearer <key-on-nuncio>"`
  via the nuncio shell so the key never leaves the box.
- Record: runs, prompt/completion tokens, cost, latency. → Phase 3 table.

### 1.5 Rollback
Restore `.env.production.pre-nosana-20261226` over `.env.production`, recreate agent (1.3).
Fallback chain already degrades safely if Nosana inference is down — no code rollback needed.

## Phase 2 — Live judge window for the agent deployment

Goal: zero-credential live endpoint during submission/judging, hard-capped cost.

1. On the deployment page: Actions → **Update Timeout** → set the maximum window.
   Done 26 Dec: **288h cap** (restarted 26 Dec ~09:08 UTC, auto-stop ≈ 7 Jan;
   worst case at $0.05/h ≈ $14.40). 168h was first set, then extended because it
   would have expired ~2 Jan, before the 5 Jan organizer deadline.
2. Actions → start the deployment (Update Replicas = 1 / Start).
3. Verify: page shows Running, replicas 1/1; `curl <endpoint>/api/health` → 200;
   record the (possibly new) endpoint URL + live-from date for the article.
4. Pin risk: if a restart lands on a pricier GPU market, re-check $/h on the page
   before leaving it up; abort if > $0.15/h.
5. **Stop manually on 5 Jan 2027** (or immediately after organizer acknowledgement),
   regardless of timeout. Verify replicas 0/1 + balance.

## Phase 3 — Evidence pack (quantified, published in the article)

Fill this table with measured values only; placeholders marked `[…]` until measured.

| Metric | Value | Source |
|---|---|---|
| Credits claimed / remaining at publish | $70.00 / $[…] | dashboard |
| Agent deployment | App ID + link (Phase 0) | dashboard |
| Time to healthy | ~90 s (503 init → 200) | 26 Dec curl timestamps |
| Health / LLM endpoints | 200 / 200 (`scripted:true` pre-Phase-1) | curl |
| Nosana-LLM briefs run (Phase 1.4) | [≥3] | prod runs |
| Tokens + cost (Nosana LLM usage API) | […] | usage endpoint totals |
| $/h GPU (RTX 3060) and proof-run cost | $0.05/h; ~2 min ≈ $0.002 | dashboard + page times |
| On-chain job list / stop txs | linked on deployment page | Solscan links there |
| Prod Arweave anchor (pre-existing) | tx in draft, verifiable | arweave.net |

Screenshot: crop the account-email header out of the Phase 0 screenshot before publishing.

## Phase 4 — Demo video (60–90 s, if time after Phase 1–3)

Shot list: (1) prod anonymous preview run, no sign-in; (2) Nosana deployment page Running +
endpoint; (3) terminal curls: health, `/api/llm`, LLM usage totals; (4) Arweave tx page;
(5) stop deployment / credits balance. Captions on. Upload unlisted, link in article.
Format discipline: full 60–90 s, published with the article, not on deadline day in the final hour.

## Phase 5 — Publish and notify (target 29–30 Dec)

1. Restructure `docs/nosana-hackernoon-update-draft.md` per Phase 3: benefit headline first,
   60-second judge box (prod preview link + `docker pull ghcr.io/thisyearnofear/bothy-agent && docker run`),
   proof table, then limitations below the fold (no DB/sidecar in agent-only container;
   Zetaris inert since snapflip decommission; scripted fallback honest).
2. Publish on HackerNoon with tags: `decentralize-ai-hackathon` (required) +
   `#gpu-marketplace #ai-inference #ai-agents #open-source-gpu-cloud`.
3. Reply to Sidra's thread the same day: article link + Nosana App ID + one-line summary.
4. Post a short X update tagging @nosana_ai @hackernoon with the article link.
5. Log publish URL + date in `docs/execution-log.md` via the agent (follow-up commit).

## Credit guardrails

- Expected total spend: Phase 2 ≤ $14.40 (288h timeout-capped; manual stop on
  5 Jan ⇒ ~$12) + Phase 1 tokens ≪ $1–5.
  Budget ceiling: stop everything if balance drops > $15 before publish.
- Check balance at each phase gate (dashboard header shows credits).
- Never leave a deployment "Always on" without a timeout or a same-session stop plan.
- The $70 is a credibility budget, not a burn target: unspent credits are the point.

## Risks / open questions

- Model availability on Nosana Inference fluctuates (404 `model_not_found` when no GPU serves
  it) — mitigated by provider fallback; pick the model at rollout time, re-check at publish.
- Per-token pricing varies by model — record the picked model's pricing before rollout.
- Endpoint URL may change when the deployment restarts (Phase 2) — update article if it does.
- Key handling: key lives only in nuncio `.env.production` (600) + the pre-nosana backup;
  `scripts/check-secrets.sh` blocks accidental commits of key-shaped strings.
