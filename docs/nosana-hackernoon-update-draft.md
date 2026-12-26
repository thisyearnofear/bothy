<!-- DRAFT v2 (restructured 26 Dec 2026) — publish by 30 Dec 2026, well ahead of the 5 Jan deadline.
     BEFORE PUBLISHING: fill the three [PHASE 1: …] placeholders from the Nosana LLM runs
     (docs/nosana-entry-plan.md Phase 1/3) and delete this comment. Do NOT publish with brackets.
     Tags: decentralize-ai-hackathon #gpu-marketplace #ai-inference #ai-agents #open-source-gpu-cloud
     Never include any API keys, DATABASE_URL, or ARWEAVE_JWK anywhere in the post. -->

# Every claim Bothy makes can be re-run on decentralized compute — and checked against an anchored receipt

*Agents, but accountable: ranked, evidence-backed winter-access and supply-chain disruption intelligence, deployed on Nosana.*

Bothy is selected for the Decentralized Compute Track (Round 2) of the Decentralized AI Hackathon. This update is the proof-of-work: our agent service, running live on Nosana right now — not a screenshot of a plan.

**Live Nosana deployment:** https://deploy.nosana.com/deployments/Hbuyy4otHPgkrXzFE9YfBaFRz835mkYsjuQuTZ5VGt8R
**Live endpoint (26 Dec 2026 – 5 Jan 2027 window):** https://3Wsvd8KswgMQ6qkm7UHV7SgZS6KLJp6rCgjoKKBqc8G3.node.k8s.prd.nos.ci/api/health

## The 60-second judge path

1. Hit the live endpoint above → `{"ok":true,"service":"bothy-agent"}`.
2. Open production Bothy (https://bothy.trustfall.xyz) and run the anonymous cited-brief preview — no sign-in needed.
3. Verify a production assessment anchored on Arweave: https://bothy.trustfall.xyz/case/a-flood-r-A6108-1793402244148
4. Reproduce it yourself: `docker pull ghcr.io/thisyearnofear/bothy-agent && docker run -p 8787:8787 -e PORT=8787 -e AGENT_HOST=0.0.0.0 ghcr.io/thisyearnofear/bothy-agent`

## Proof, with numbers

| Check | Result |
|---|---|
| Nosana deployment | App ID `Hbuyy4otHPgkrXzFE9YfBaFRz835mkYsjuQuTZ5VGt8R`, RTX 3060 @ $0.05/h, 1 replica, 288h timeout cap |
| Time to healthy | 503 "Service Initializing" → 200 in ~90 s on first run; <1 min on restart |
| `GET /api/health` | 200 `{"ok":true,"service":"bothy-agent"}` |
| `GET /api/llm` | 200, provider list + fallback mode reported honestly |
| On-chain job record | Job-list and job-stop transactions linked from the deployment page (Solscan) |
| Credits | $70.00 claimed; balance unchanged after the proof runs (minutes of $0.05/h compute) |
| Model runs on Nosana inference | [PHASE 1: N briefs, tokens, total cost from the usage API] |
| Model serving (Phase 1) | [PHASE 1: model id, $/1M tokens, latency] |

## How the compute is load-bearing

This isn't a container parked on a GPU for a badge. Two Nosana surfaces do work in the loop:

- **The agent deployment itself** runs Bothy's investigation API — health-checked, port-exposed, and live for the whole submission window under a hard timeout cap, so judges can poke it instead of trusting a screenshot.
- **Nosana LLM Inference** (`https://inference.nosana.com/v1`, OpenAI-compatible) serves the model in Bothy's provider chain that drafts brief claim text. [PHASE 1: N production briefs drafted this way; citation checks deterministic and unchanged.] The chain is free-first with graceful degradation: if a model isn't being served, Bothy falls through to the next provider, then to its deterministic scripted brain — it never invents citations to fill a gap.

## What Bothy does

Given a scenario — a closed pass, a delayed shipment, a gallium supply shock — Bothy traces impact through versioned knowledge graphs and a Postgres evidence ledger: ranked findings, cited claims, witness packs pinned to exact graph revisions, and hash-only receipts anchored on Arweave that anyone can verify after the fact. No buyer-sensitive data goes on-chain; receipts are hashes.

## Credit discipline

$70 goes a long way if you don't leave an "Infinite Strategy" deployment burning GPU-hours. Our rules: cheapest sufficient GPU (RTX 3060 at $0.05/h — this workload is an API + inference client, not training), replica count 1, a 288-hour timeout cap (worst case ≈ $14.40, planned manual stop 5 Jan), and per-token inference billing measured from Nosana's own usage API. [PHASE 1: total spent to publish date.]

## Honest limitations (below the fold, on purpose)

- The deployed Nosana container is agent-only: no `DATABASE_URL` and no graph sidecar inside it, by design. Job definitions are public (IPFS), so secrets never go in them — DB-backed endpoints correctly report unavailable there, while production (where the Neon DB and signing keys live server-side) serves the full loop.
- Zetaris federation is currently inert: our former self-hosted federation host was decommissioned in December 2026 and no replacement is provisioned yet. Previews state that gap instead of faking data.
- LLM drafting is assist-only. Final claims, citations, and approvals are deterministic code and named humans, respectively.

## Links

- Production: https://bothy.trustfall.xyz
- Repo: https://github.com/thisyearnofear/bothy (`nosana.json` job definition + agent Dockerfile included)
- Arweave anchor: https://arweave.net/tx/uy2raHTZgIsTw7KG9ZabR4wYQ1V_7tGp3SrrIwAT2NY

Thanks to Nosana and HackerNoon for the credits and the track. @nosana_ai @hackernoon

#decentralize-ai-hackathon #gpu-marketplace #ai-inference #ai-agents #open-source-gpu-cloud #developer-tools
