<!-- DRAFT — paste into HackerNoon, add the Nosana deployment link, publish by 5 Jan 2027.
     Tags: decentralize-ai-hackathon #gpu-marketplace #ai-inference #ai-agents #open-source-gpu-cloud
     Do NOT include any API keys, DATABASE_URL, or ARWEAVE_JWK anywhere in the post. -->

# Bothy on Nosana: accountable AI agents on decentralized compute

*Agents, but accountable — ranked, evidence-backed winter-access and supply-chain disruption intelligence.*

Bothy is selected for the Decentralized Compute Track (Round 2) of the Decentralized AI Hackathon, and we're putting our Nosana compute credits to work this week.

## What we deployed

Our agent service — the investigation engine behind Bothy — packaged as a container (`ghcr.io/thisyearnofear/bothy-agent`) and deployed on Nosana from the job definition in our repo (`nosana.json`). The container exposes its health endpoint (`GET /api/health`), so judges and anyone following along can verify the deployment is live, not just claimed.

**Nosana deployment:** [PASTE DEPLOYMENT / APP LINK HERE]

Architecture notes, honestly stated:

- The agent runs its deterministic, evidence-backed scoring locally; LLM providers are external and optional — with no keys configured, assessments degrade gracefully to a scripted brain rather than failing or faking citations. The Nosana deployment uses that mode on purpose: no secrets in a public job definition (ever — see below).
- `DATABASE_URL` and wallet keys are **not** in `nosana.json`: job definitions are published to public IPFS, so a key there would be a leaked private key. Receipt anchoring to Arweave stays on our production deployment, where the wallet lives in a server-local env file. A production-anchored assessment you can verify yourself: https://bothy.trustfall.xyz/case/a-flood-r-A6108-1793402244148 (Arweave tx `uy2raHTZgIsTw7KG9ZabR4wYQ1V_7tGp3SrrIwAT2NY` — check: https://arweave.net/tx/uy2raHTZgIsTw7KG9ZabR4wYQ1V_7tGp3SrrIwAT2NY).
- We deliberately retired our previous self-hosted federation host in December and are running this deployment inert on that front rather than pretending otherwise. Accountable agents should be accountable about their own stack, too.

## Credit discipline

$70 of credits goes a long way *if* you don't leave an "Infinite Strategy" deployment burning GPU-hours. Our settings: **Simple** deployment strategy, **Replica Count = 1**, short container timeout, CPU market (this workload is an API container, not GPU inference), and we stop the deployment as soon as the proof-of-work checks pass. One-hour runs, not 24/7.

## What Bothy does

Given a scenario (a closed pass, a delayed shipment, a gallium supply shock), Bothy traces impact through versioned knowledge graphs and a Postgres evidence ledger: ranked findings, cited claims, witness packs with pinned graph revisions, and hash-anchored receipts on Arweave that anyone can verify after the fact. Live production demo: https://bothy.trustfall.xyz

Repo: https://github.com/thisyearnofear/bothy

Next milestones: hardened reproducible one-liner (`docker pull …/bothy-agent && docker run`), and a proper model-serving deployment once the assessment chain needs dedicated GPU inference rather than external providers.

Thanks to Nosana and HackerNoon for the credits and the track. @nosana_ai @hackernoon

#decentralize-ai-hackathon #gpu-marketplace #ai-inference #ai-agents #open-source-gpu-cloud #developer-tools
