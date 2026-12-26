<!-- DRAFT — paste into HackerNoon and publish by 5 Jan 2027. Deployment link/App ID filled in 26 Dec 2026 after live proof run (deployment stopped).
     Tags: decentralize-ai-hackathon #gpu-marketplace #ai-inference #ai-agents #open-source-gpu-cloud
     Do NOT include any API keys, DATABASE_URL, or ARWEAVE_JWK anywhere in the post. -->

# Bothy on Nosana: accountable AI agents on decentralized compute

*Agents, but accountable — ranked, evidence-backed winter-access and supply-chain disruption intelligence.*

Bothy is selected for the Decentralized Compute Track (Round 2) of the Decentralized AI Hackathon, and we're putting our Nosana compute credits to work this week.

## What we deployed

Our agent service — the investigation engine behind Bothy — packaged as a container (`ghcr.io/thisyearnofear/bothy-agent`) and deployed on Nosana from the job definition in our repo (`nosana.json`). The container exposes its health endpoint (`GET /api/health`), so judges and anyone following along can verify the deployment is live, not just claimed.

**Nosana deployment:** https://deploy.nosana.com/deployments/Hbuyy4otHPgkrXzFE9YfBaFRz835mkYsjuQuTZ5VGt8R (App ID `Hbuyy4otHPgkrXzFE9YfBaFRz835mkYsjuQuTZ5VGt8R`, RTX 3060 at $0.05/h — deployed 26 Dec 2026, proof checks run, then stopped to conserve credits; the endpoint is offline by design after the proof window).

Proof results from the live deployment, unedited: `GET /api/health` → 200 `{"ok":true,"service":"bothy-agent"}`; `GET /api/llm` → 200, listing the free Qwen provider with `scripted: true` (deterministic fallback, no keys in the job). DB-backed scenarios returned 503 ("road catalogue unavailable") and the graph bridge reported unavailable — exactly as designed for a secret-free, sidecar-free agent-only container, and stated here rather than hidden.

Architecture notes, honestly stated:

- The agent runs its deterministic, evidence-backed scoring locally; LLM providers are external and optional — with no keys configured, assessments degrade gracefully to a scripted brain rather than failing or faking citations. The Nosana deployment uses that mode on purpose: no secrets in a public job definition (ever — see below).
- `DATABASE_URL` and wallet keys are **not** in `nosana.json`: job definitions are published to public IPFS, so a key there would be a leaked private key. Receipt anchoring to Arweave stays on our production deployment, where the wallet lives in a server-local env file. A production-anchored assessment you can verify yourself: https://bothy.trustfall.xyz/case/a-flood-r-A6108-1793402244148 (Arweave tx `uy2raHTZgIsTw7KG9ZabR4wYQ1V_7tGp3SrrIwAT2NY` — check: https://arweave.net/tx/uy2raHTZgIsTw7KG9ZabR4wYQ1V_7tGp3SrrIwAT2NY).
- We deliberately retired our previous self-hosted federation host in December and are running this deployment inert on that front rather than pretending otherwise. Accountable agents should be accountable about their own stack, too.

## Credit discipline

$70 of credits goes a long way *if* you don't leave an "Infinite Strategy" deployment burning GPU-hours. Our settings: **Replica Count = 1**, the cheapest GPU market on the board (RTX 3060, $0.05/h — this workload is an API container, not GPU inference, so paying for a 5090 would be theatre), and we stopped the deployment minutes after the proof-of-work checks passed. Balance afterwards: still $70.00. Minutes-long proof runs, not 24/7.

## What Bothy does

Given a scenario (a closed pass, a delayed shipment, a gallium supply shock), Bothy traces impact through versioned knowledge graphs and a Postgres evidence ledger: ranked findings, cited claims, witness packs with pinned graph revisions, and hash-anchored receipts on Arweave that anyone can verify after the fact. Live production demo: https://bothy.trustfall.xyz

Repo: https://github.com/thisyearnofear/bothy

Next milestones: hardened reproducible one-liner (`docker pull …/bothy-agent && docker run`), and a proper model-serving deployment once the assessment chain needs dedicated GPU inference rather than external providers.

Thanks to Nosana and HackerNoon for the credits and the track. @nosana_ai @hackernoon

#decentralize-ai-hackathon #gpu-marketplace #ai-inference #ai-agents #open-source-gpu-cloud #developer-tools
