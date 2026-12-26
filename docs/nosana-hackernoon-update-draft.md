# I Asked My AI Agent for One Road Warning. It Filed Three.

> **Post-submission status (26 Dec, late):** submitted text below is unchanged.
> Since submission the attribution fix has shipped: warning lines now name
> their issuing source, `finish()` flags unsupported issuers via
> `verify:attribution`, and the A6108 rerun
> `a-flood-r-A6108-1798314022756` names the Environment Agency correctly
> (receipt block 2,070,724). The verifier now pins seven receipts. If editors
> request changes, update the "all six" count and the FW1 paragraph to point
> at the sequel post (`docs/nosana-follow-up-posts.md`).

![Cover: A printer feeds a winding road into a snowy pass](https://cdn.hackernoon.com/images/WyGACc1m94aFr3zMekufNhiMxIP2-of83fr4.jpeg)

You press Print. Nothing happens.

You give the printer a generous ten seconds. You press Print again. Someone at the next desk leans over and helpfully presses it a third time.

Then the machine wakes up.

Three copies in the tray. Usually you keep one and recycle the other two. But what if the numbers on the copies are different?

*I build Bothy, and Nosana provided $70 in hackathon compute credits. I used AI to help research and draft this story, test the code, and make the illustrations and demo.*

## Which one would you sign?

Bothy is an open-source agent for people who have to make a call about a road in bad weather. Think of a duty officer trying to weigh a snow warning, a sudden drop in traffic speed and a report of drifting snow. A road closure could cost a home carer an hour on a detour. Leaving it open could strand them halfway up the pass.

[In November](https://hackernoon.com/bothy-building-verifiable-ai-decisions-with-arweave-receipts) I wrote about giving that officer a way to check whether a draft had changed. I said I'd try running the AI part on Nosana next.

On 26 December, I replayed a winter scenario on the A66 at Stainmore. At 18:40, traffic had slowed from 60 to 18 km/h. The drifting snow report came at 19:30. What should the officer know at 21:30?

Bothy gave me one answer on screen. In the review queue I found three.

I checked the other two test roads. Three records apiece. On the A5094, the [first draft](https://bothy.trustfall.xyz/case/a-live-r-A5094-1798297313663) and the [one I got back](https://bothy.trustfall.xyz/case/a-live-r-A5094-1798297321492) agreed on the risk score, 0.97. But the model's confidence had gone from 0.82 to 0.72.

![Two pending A5094 dockets with the same 0.97 score but confidence of 0.82 and 0.72](https://cdn.hackernoon.com/images/WyGACc1m94aFr3zMekufNhiMxIP2-r093fvt.jpeg)

*Two of the three A5094 drafts. The risk engine scored the same evidence both times. Illustration: Bothy.*

The printer had rewritten the letter between copies.

Nobody received a warning. These were public and synthetic test scenarios, not travel advice. But I'd built a system that asked a human to take responsibility for a decision, then made them guess which draft was theirs.

**[Watch the 82-second walkthrough](https://www.youtube.com/watch?v=X6KwesEXXdk)** or [skip to the production retest at 0:50](https://youtu.be/X6KwesEXXdk?t=50).

## Who kept pressing Print?

Here's what I sent to Nosana. Bothy's production agent called `qwen/qwen4-35b-a3b-basalt-ada` through the Nosana Inference API. The model chose which tools to call, read the results and proposed wording, a rationale and a priority. That let me use a 35B-class model without running it on the server that holds the review queue.

Bothy calculated the score and assembled the evidence list. The model could see the prompt and tool results. It didn't have the database credentials or the key that signs receipts. It did have access to a tool called `create_human_review`.

That last permission was enough.

The first agent loop, Strands, called the tool. Bothy saved the draft. To check that the job was done, the loop looked for a field called `causal_chain` in the tool trace. I'd kept the trace short: route, confidence, priority. The field it was waiting for was never going to be there.

**Copy one:** the write succeeded, but the loop thought it had failed.

**Copy two:** the next provider was paused. The fallback adapter went back to Nosana, got another answer and saved it.

**Copy three:** the code that wraps up every assessment saved that last answer again.

Why not just add the missing field? That would have made the first loop stop sooner. It would still have left two places with permission to put paper in the tray.

[The fix](https://github.com/thisyearnofear/bothy/commit/350d3db061e17c42e2304f39dba581df34e1118b) was to let the model loops propose drafts and give just the final step permission to queue one. If an attempt fails, its proposal goes with it. This handles retries inside one assessment. It doesn't stop two people in different browsers from requesting the same assessment.

## Three roads, six runs

First I ran the agent in a container with networking disabled. I replayed the three saved proposals through the real SDK and risk engine, with simulated model responses and a stand-in database that counted writes. The old code attempted nine review writes and nine audit entries. The patch attempted three of each.

Then I deployed the fix and ran the same three cases again on Nosana. Same routes, same scenario times, same model. The scores and evidence lists matched across each pair. This time the database held **one new pending review and one creation audit per request**. No notifications went out.

![Time to a receipt fell on all three roads; exact seconds in the table](https://cdn.hackernoon.com/images/WyGACc1m94aFr3zMekufNhiMxIP2-pfa3fa3.jpeg)

*Three matched pairs, 26 December 2026. The clock stops before upload to Arweave. Chart: Bothy.*

| Scenario | Before | After | Pending reviews | Arweave, before / after |
|---|---:|---:|---:|---|
| A66 winter | [26.975 s](https://bothy.trustfall.xyz/case/a-backtest-r-A66-1798297275461) | [13.627 s](https://bothy.trustfall.xyz/case/a-backtest-r-A66-1798300401939) | 3 to 1 | [Before](https://arweave.net/6NLzS02HaRmI0PAdd2ZtyglwzdeXdo7RTkVUEysKKYA) / [After](https://arweave.net/tft7Sn-TJyZF_rEzXli7xYs0pVJ6lF6STRR9iG6hXy0) |
| A6108 flood | [20.556 s](https://bothy.trustfall.xyz/case/a-flood-r-A6108-1798297298709) | [11.865 s](https://bothy.trustfall.xyz/case/a-flood-r-A6108-1798300419579) | 3 to 1 | [Before](https://arweave.net/E8MtlcmchrZUTr7mkE8kUfP2fXfrH5IuKDL12muy7ig) / [After](https://arweave.net/wRGqVT3LsIiXScJouDt3s5n97gd_38dfz0E3b6sqCgk) |
| A5094 live desk | [19.079 s](https://bothy.trustfall.xyz/case/a-live-r-A5094-1798297321492) | [11.654 s](https://bothy.trustfall.xyz/case/a-live-r-A5094-1798300437637) | 3 to 1 | [Before](https://arweave.net/TLNaAf4Fp5CNf3WLri-AVxkykMGhO11BX9_RTkxRf0E) / [After](https://arweave.net/wt9VVdSI_8JRP2WkAYuIT0iyY47WPhAzCPUhd9_4XxI) |

The median fell from 20.556 to 11.865 seconds. I timed from `pipeline:start` to the timestamp on the generated receipt, before upload or blockchain confirmation. The review event itself moved across the database write in the patch, so it would have made a poor finish line.

All three retests finished on the first provider attempt instead of the third. One attempt can include several calls to the model. With one pair per road, I wouldn't promise the same speed-up tomorrow.

## The receipt that matched a mistake

Try the [new A66 case](https://bothy.trustfall.xyz/case/a-backtest-r-A66-1798300401939). No sign-in. Click **Verify** beside the generated receipt. The browser calculates a fingerprint of the draft and its evidence and compares it with [the one on Arweave](https://arweave.net/tft7Sn-TJyZF_rEzXli7xYs0pVJ6lF6STRR9iG6hXy0). Look for **Matches the record on screen**.

Now open [the A6108 flood record](https://bothy.trustfall.xyz/api/assessments/a-flood-r-A6108-1798300419579) and search for `FW1`.

The draft says **Met Office**. The evidence says **Environment Agency**.

The warning tool passed along the warning ID and the text, but left out the agency's name. The model supplied the wrong one. The receipt matches perfectly.

That's the limit of a receipt. It can tell you what came out of the printer. It can't tell you whether to sign it.

I left the draft pending. Next I'd pass the agency through with the warning ID and check the attribution against the evidence before a draft reaches the officer.

## Check my work

The [A66 trace](https://bothy.trustfall.xyz/api/assessments/a-backtest-r-A66-1798300401939) shows the five phases, the successful `engine:strands` attempt and one `create_human_review` entry. The trace is separate from the receipt. The receipt doesn't attest to which GPU ran the model or whether a human approved the warning.

From the [Bothy repository](https://github.com/thisyearnofear/bothy), run [`node scripts/verify-nosana.mjs`](https://github.com/thisyearnofear/bothy/blob/da7909d/scripts/verify-nosana.mjs) with Node 22.18 or later. No package installation, account or new inference call is needed.

The script checks all six returned assessments against their pinned Arweave transactions, then adds one exclamation mark to a copy of each draft in memory. All six originals matched. All six edited copies failed. The receipts landed in blocks 2,070,591 and 2,070,612. The three new transactions cost 0.008154534189 AR in total.

## Where the credits went

The inference rates I saw were $0.02 per million input tokens and $0.35 per million output tokens. The billing history showed 38 inference entries and 38 refunds during the first three runs. Those are account entries, not token counts. My runtime key can't read itemised usage, so I can't give you a defensible price per warning.

I also [deployed the agent container on Nosana](https://deploy.nosana.com/deployments/Hbuyy4otHPgkrXzFE9YfBaFRz835mkYsjuQuTZ5VGt8R). App ID: `Hbuyy4otHPgkrXzFE9YfBaFRz835mkYsjuQuTZ5VGt8R`. The [health check](https://3Wsvd8KswgMQ6qkm7UHV7SgZS6KLJp6rCgjoKKBqc8G3.node.k8s.prd.nos.ci/api/health) returned 200 after about 90 seconds. That RTX 3060 replica cost $0.05 an hour. It hosted the container without a database or signing key. It didn't serve Qwen. The inference API did.

Before the retest, the dashboard showed $69.46 in credits and $0.52 reserved for jobs. A reservation isn't a settled charge. The deployment uses the Infinite strategy, so I'm planning to stop it manually on 5 January.

*I build [Bothy](https://bothy.trustfall.xyz). This is my Decentralize AI Hackathon progress update for the Nosana track. The scenarios are illustrative. The cover and figures are original, AI-assisted illustrations.*
