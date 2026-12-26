// Read-only evidence check. Node >=22.18; no packages, account or model call.
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { assessmentAnchorPayload, canonicalJSON } from "../packages/shared/src/anchor.ts";

// Pin the published transactions rather than asking Bothy which receipt to trust.
const cases = [
  ["a-backtest-r-A66-1798297275461", "6NLzS02HaRmI0PAdd2ZtyglwzdeXdo7RTkVUEysKKYA"],
  ["a-flood-r-A6108-1798297298709", "E8MtlcmchrZUTr7mkE8kUfP2fXfrH5IuKDL12muy7ig"],
  ["a-live-r-A5094-1798297321492", "TLNaAf4Fp5CNf3WLri-AVxkykMGhO11BX9_RTkxRf0E"],
];

async function read(url) {
  const res = await fetch(url, { signal: AbortSignal.timeout(15_000) });
  if (res.status !== 200) throw new Error(`${url}: HTTP ${res.status}`);
  return res.text();
}

const digest = (record) =>
  createHash("sha256").update(canonicalJSON(assessmentAnchorPayload(record))).digest("hex");

async function verify(id, tx) {
  const gateway = `https://arweave.net/tx/${tx}`;
  const [recordText, data, statusText] = await Promise.all([
    read(`https://bothy.trustfall.xyz/api/assessments/${id}`),
    read(`${gateway}/data`),
    read(`${gateway}/status`),
  ]);
  const record = JSON.parse(recordText);
  const receipt = JSON.parse(Buffer.from(data, "base64url").toString("utf8"));
  const status = JSON.parse(statusText);
  assert.ok(status.number_of_confirmations >= 1, "transaction not confirmed");
  assert.equal(record.id, id);
  assert.equal(receipt.app, "bothy");
  assert.equal(receipt.kind, "assessment");
  assert.equal(receipt.moment, "generated");
  assert.equal(receipt.subjectId, id);
  assert.equal(receipt.routeId, record.routeId);
  assert.equal(receipt.scenario, record.scenario);
  assert.equal(digest(record), receipt.digest, "public record does not match receipt");
  // Negative control: change only a local copy, never the public record.
  assert.notEqual(digest({ ...record, draft: record.draft + "!" }), receipt.digest);
  console.log(`${record.routeId} | block ${status.block_height} | original MATCH | edited copy REJECTED`);
}

for (const [id, tx] of cases) {
  try {
    await verify(id, tx);
  } catch (error) {
    console.error(`${id} | NOT VERIFIED | ${error.message}`);
    process.exitCode = 1;
  }
}
