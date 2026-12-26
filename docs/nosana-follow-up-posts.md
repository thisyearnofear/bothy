# Nosana follow-up posts — skeletons

Two sequel posts planned for the Decentralize AI Hackathon Round 2 window,
modelled on what worked for Round 1 winners (serial build journey, each post
feeding the next). Both carry the sponsored tags and independently qualify for
the $450 follow-up pool. Publish only after the linked evidence exists — never
promise a case URL or receipt ID before it is live and verified.

Prerequisite for post 2 — **met 26 Dec**: attribution fix deployed to
production, A6108 rerun produced
[`a-flood-r-A6108-1798314022756`](https://bothy.trustfall.xyz/case/a-flood-r-A6108-1798314022756)
with receipt `6nw_zO6qnh-rVsYmBsFGURBnJzJ9P7Vpnbi03K8mHoc` (Arweave block
2,070,724, verified by `scripts/verify-nosana.mjs`). Outcome: the draft now
reads "active EA AMBER flood warning (FW1)" and cites "Environment Agency
flood warning" — correct attribution, no `verify:attribution` flag, identical
score/evidence, one review, one audit, 17.4 s wall time on the first provider
attempt. Remaining before publishing: screenshot the case-page trace, decide
whether to also rerun A66/A5094 for a full trio, and write in the author's
voice.

---

## Post 2 — "The receipt preserved our error. Here's what we did about it."

**Angle:** the first article ended with a verified receipt containing a factual
mistake. This post is the second act — the fix, measured the same way.

**Suggested shape:**

1. **Cold open** — one line callback: the A6108 draft said "Met Office"; the
   evidence said Environment Agency; the receipt faithfully preserved the lie.
   Receipts prove what came out, not whether it should be signed.
2. **Why it happened** — the tool surface never named the issuer: the tool was
   described as "Active Met Office weather warnings" and its output omitted the
   source field. The model didn't hallucinate an agency; it repeated the only
   one the interface offered.
3. **The fix, in two layers** — root cause (every warning line now carries
   `Source:`, descriptions issuer-neutral) plus a deterministic guard: any
   issuer named in a draft or causal chain with no supporting ledger source is
   flagged `verify:attribution` in the tool trace. The draft is never rewritten —
   the receipt still preserves exactly what the model produced, error included.
4. **The rerun** — new A6108 production case, new Arweave receipt, before/after
   table in the same format as the first article. Report honestly whichever
   way the model behaves; a flagged trace entry is a feature, not a failure.
5. **What this proves about verifiability** — the receipt didn't prevent the
   error; it made the error *findable*. Verification and human oversight are
   complements. This is the article's thesis, now demonstrated twice.

**Evidence to capture at rerun time:** new case URL, Arweave tx ID + block,
pipeline-to-receipt time, review/audit counts (expect 1/1), whether
`verify:attribution` fired, screenshot of the case page trace.

**Tags:** same six as post 1 (`ai-inference`, `gpu-marketplace`,
`decentralize-ai-hackathon`, `decentralize-ai`, `nosana`, `ai-agents`).

---

## Post 3 — "Anyone can check our work."

**Angle:** the verifier is the product's most unusual property — make
falsifiability itself the story. Nobody else in the field offers judges a
30-second way to prove us wrong.

**Suggested shape:**

1. **Hook** — "Every AI product says 'trust me.' Ours says 'check.'" Six
   Arweave receipts, one command, no credentials, no API key, no trust in us.
2. **The 60 seconds** — screen-capture `node scripts/verify-nosana.mjs`
   end-to-end: fetch receipts from Arweave, recompute hashes, compare against
   the published case records. Then the tamper test: flip one character in a
   local copy, watch verification fail.
3. **What a receipt actually proves — and doesn't** — receipts bind the output
   to a transaction on a public ledger; they do not prove the output was
   *right*. The FW1 misattribution is the perfect illustration, and post 2 is
   the follow-through. (Link post 2 once published.)
4. **Why this matters for agents generally** — as agents act in the world,
   "what did it do?" needs an answer that survives the operator. Our receipts
   are one implementation; the pattern (hash the output, anchor it, publish the
   verifier) is the transferable part.
5. **Invite** — explicitly invite readers and judges to run the verifier and
   report discrepancies. A claim that survives attempted falsification is the
   strongest thing we can publish.

**Evidence:** verifier output capture, Arweave gateway links for all seven txs,
the tamper-fail output. All already exist; no new paid runs needed.

**Tags:** same six sponsored tags. Consider leading with `ai-provenance` if it
is an accepted sponsored tag for this track — check the tag list on the
announcement post before publishing.

---

## Sequencing notes

- Post 1 must be published first; both sequels link back to it.
- Space posts across December–January rather than same-week, to compound
  readership the way zkzkAgent's Round 1 cadence did.
- Each post should stand alone for a judge who finds it via tags, while
  rewarding readers who follow the series.
- After each publication: log URL + date in `docs/execution-log.md`, update
  `docs/nosana-entry-plan.md`, and include the link in any organiser reply.
