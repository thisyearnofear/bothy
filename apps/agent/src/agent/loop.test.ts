import assert from "node:assert/strict";
import test, { type TestContext } from "node:test";
import { Agent, ZodTool } from "@strands-agents/sdk";
import { pool } from "../db";
import { runAssessment } from "./loop";

// One write per uncached run, none on a cache hit. No notification before approval.

const ROUTE = {
  id: "r-A66",
  name: "Stainmore",
  region: "Cumbria",
  lat: 54.5,
  lng: -2.1,
  geom: "LINESTRING(-2.1 54.5,-2.0 54.6)",
  length_km: 40,
  max_gradient: 7,
  max_elev_m: 450,
  exposure: 0.7,
  ploughed: true,
  hazards: ["snow"],
  actor: "Duty Officer",
};

interface DbLog {
  assessments: unknown[][];
  audits: unknown[][];
  sql: string[];
}

function stubDb(t: TestContext, events: unknown[] = []): DbLog {
  const log: DbLog = { assessments: [], audits: [], sql: [] };
  t.mock.method(pool, "query", async (sql: string, values: unknown[] = []) => {
    log.sql.push(sql);
    if (/FROM routes/.test(sql)) return { rows: [ROUTE] };
    if (/FROM signal_events/.test(sql)) return { rows: events };
    if (/FROM incidents/.test(sql)) return { rows: [] };
    if (/INSERT INTO assessments/.test(sql)) {
      log.assessments.push(values);
      return { rows: [] };
    }
    if (/FROM assessments WHERE id/.test(sql)) {
      const found = log.assessments.find((v) => v[0] === values[0]);
      assert.ok(found, `assessment ${values[0]} was inserted`);
      const [
        id, scenario, route_id, at, score, label, confidence,
        causal_chain, evidence, draft, responsible_actor, priority,
        engine, tool_trace, phases,
      ] = found;
      return {
        rows: [{
          id, scenario, route_id, at, score, label, confidence,
          causal_chain: JSON.parse(causal_chain as string),
          evidence: JSON.parse(evidence as string),
          draft, responsible_actor, priority,
          status: "pending", decision_note: null, decided_at: null,
          engine, tool_trace: JSON.parse(tool_trace as string),
          phases: JSON.parse(phases as string),
        }],
      };
    }
    if (/INSERT INTO audit_log/.test(sql)) {
      log.audits.push(values);
      return { rows: [] };
    }
    throw new Error(`unexpected SQL in test: ${sql}`);
  });
  return log;
}

function assertSingleWrite(log: DbLog, row: { id: string; engine: string; toolTrace: unknown }, engine: string) {
  assert.equal(log.assessments.length, 1, "exactly one pending row per request");
  assert.equal(log.audits.length, 1, "exactly one creation audit per request");
  assert.match(String(log.audits[0]![2]), /create_human_review/);
  assert.equal(log.assessments[0]![12], engine);
  assert.equal(row.engine, engine);
  assert.equal(row.id, log.assessments[0]![0]);
  const stored = JSON.parse(log.assessments[0]![13] as string) as { tool: string; summary?: string }[];
  const live = row.toolTrace as { tool: string; summary?: string }[];
  for (const trace of [stored, live]) {
    const writes = trace.filter((t) => t.tool === "create_human_review");
    assert.equal(writes.length, 1, "one create_human_review in trace");
    assert.match(writes[0]!.summary ?? "", new RegExp(row.id));
  }
  assert.equal(log.sql.filter((s) => /notification|subscription/i.test(s)).length, 0, "no notification SQL before approval");
}

const validProposal = (route = "r-A66", draft = "Do not travel on Stainmore. Sources: Met Office 2026.") => ({
  route_id: route,
  causal_chain: ["Met Office 2026 amber snow warning raises risk", "Stainmore exposure 0.7 raises risk"],
  confidence: 0.8,
  draft,
  responsible_actor: "Duty Officer",
  priority: "urgent" as const,
});

// Invokes the real registered create_human_review callback inside the per-
// attempt toolset, then either returns (success) or throws (mid-turn failure).
function mockStrandsInvoke(t: TestContext, proposals: unknown[], failAfter: boolean) {
  t.mock.method(Agent.prototype, "invoke", async function (this: Agent) {
    const reviewTool = this.toolRegistry.get("create_human_review");
    assert.ok(reviewTool);
    assert.ok(reviewTool instanceof ZodTool);
    for (const p of proposals) await reviewTool.invoke(p);
    if (failAfter) throw new Error("stream died mid-turn");
    return {};
  });
}

function useProviderEnv(t: TestContext) {
  const env = process.env;
  process.env = { ...env, BOTHY_LLM_PROVIDERS: "qwen-hf", QWEN_HF_MODEL: "Qwen/Qwen3.8-27B" };
  for (const name of ["NEBIUS_API_KEY", "VENICE_API_KEY", "OPENROUTER_API_KEY", "OPENAI_API_KEY", "OPENAI_BASE_URL", "OLLAMA_BASE_URL"]) delete process.env[name];
  t.after(() => { process.env = env; });
}

// OpenAI-compatible non-streaming chat completion carrying tool_calls.
function toolCallResponse(toolCalls: Array<{ name: string; args: unknown }>) {
  return new Response(JSON.stringify({
    choices: [{
      message: {
        role: "assistant",
        content: null,
        tool_calls: toolCalls.map((tc, i) => ({
          id: `call_${i}`, type: "function",
          function: { name: tc.name, arguments: JSON.stringify(tc.args) },
        })),
      },
      finish_reason: "tool_calls",
    }],
  }), { status: 200, headers: { "content-type": "application/json" } });
}

const textResponse = (content: string) =>
  new Response(JSON.stringify({ choices: [{ message: { role: "assistant", content }, finish_reason: "stop" }] }),
    { status: 200, headers: { "content-type": "application/json" } });

test("Strands success: proposal persisted once, engine llm, no raw-provider call", async (t) => {
  useProviderEnv(t);
  const log = stubDb(t);
  mockStrandsInvoke(t, [validProposal()], false);
  let fetches = 0;
  t.mock.method(globalThis, "fetch", async () => { fetches++; return new Response("{}", { status: 500 }); });

  const row = await runAssessment({ scenario: "backtest", routeId: "r-A66", at: "2026-12-26T15:00:50Z", engine: "llm", force: true });

  assert.equal(fetches, 0, "raw provider chain not invoked");
  assertSingleWrite(log, row, "llm");
  assert.equal(row.draft, validProposal().draft);
  assert.equal(row.status, "pending");
  const trace = row.toolTrace as { tool: string; args?: Record<string, unknown> }[];
  const strandsMark = trace.find((e) => e.tool === "engine:strands");
  assert.equal(strandsMark?.args?.provider, "qwen-hf");
  assert.equal(strandsMark?.args?.model, "Qwen/Qwen3.8-27B");
});

test("Strands failure after proposal: raw adapter persists first valid draft only", async (t) => {
  useProviderEnv(t);
  const log = stubDb(t);
  const leaked = "STRANDS LEAK DRAFT must not persist";
  mockStrandsInvoke(t, [validProposal("r-A66", leaked)], true);
  const drafts = [
    validProposal("r-A66", "First valid raw draft wins. Sources: Met Office 2026."),
    validProposal("r-A66", "Second draft must be ignored."),
  ];
  t.mock.method(globalThis, "fetch", async () => toolCallResponse(
    drafts.map((d) => ({ name: "create_human_review", args: d })),
  ));

  const row = await runAssessment({ scenario: "backtest", routeId: "r-A66", at: "2026-12-26T15:01:20Z", engine: "llm", force: true });

  assertSingleWrite(log, row, "llm");
  assert.equal(row.draft, drafts[0]!.draft);
  assert.notEqual(row.draft, leaked);
  assert.ok((row.toolTrace as { tool: string }[]).some((e) => e.tool === "engine:llm"));
});

test("Failed/invalid proposals fall through to scripted fallback: one write", async (t) => {
  useProviderEnv(t);
  const log = stubDb(t);
  mockStrandsInvoke(t, [], true);
  const responses = [
    toolCallResponse([
      { name: "create_human_review", args: validProposal("r-WRONG") },
      { name: "create_human_review", args: { route_id: "r-A66" } }, // malformed
    ]),
    textResponse("Done"),
  ];
  t.mock.method(globalThis, "fetch", async () => responses.shift() ?? textResponse("Done"));

  const row = await runAssessment({ scenario: "backtest", routeId: "r-A66", at: "2026-12-26T15:01:45Z", engine: "llm", force: true });

  assertSingleWrite(log, row, "scripted");
  assert.match(row.draft, /Bothy draft/);
  const trace = row.toolTrace as { tool: string }[];
  assert.ok(trace.some((e) => e.tool === "engine:fallback"));
});

const MET_OFFICE_WARNING = {
  id: "W1", scenario: "backtest", kind: "warning", route_id: null,
  at: "2026-03-10T00:00:00.000Z", source: "Met Office (Weather DataHub)",
  headline: "AMBER warning - snow & severe blizzards", detail: "Gusts to 70mph.",
  payload: { level: "amber", hazards: ["snow", "wind"], validFrom: "2026-03-10T00:00:00.000Z", validTo: "2026-03-20T00:00:00.000Z" },
};

test("get_weather_warning output names the issuing source", async (t) => {
  stubDb(t, [MET_OFFICE_WARNING]);
  const row = await runAssessment({ scenario: "backtest", routeId: "r-A66", at: "2026-03-12T12:00:00Z", engine: "scripted", force: true });
  const call = (row.toolTrace as { tool: string; summary?: string }[]).find((e) => e.tool === "get_weather_warning");
  assert.match(call?.summary ?? "", /Source: Met Office/);
});

test("Draft naming an unsupported issuer is flagged in trace; draft preserved verbatim", async (t) => {
  useProviderEnv(t);
  const log = stubDb(t, [MET_OFFICE_WARNING]);
  const wrongDraft = "The Environment Agency warns of flooding on Stainmore. Sources: Met Office 2026.";
  mockStrandsInvoke(t, [validProposal("r-A66", wrongDraft)], false);

  const row = await runAssessment({ scenario: "backtest", routeId: "r-A66", at: "2026-03-12T12:00:00Z", engine: "llm", force: true });

  assertSingleWrite(log, row, "llm");
  assert.equal(row.draft, wrongDraft, "the model's words are never rewritten");
  const flags = (row.toolTrace as { tool: string; ok?: boolean; summary?: string }[]).filter((e) => e.tool === "verify:attribution");
  assert.equal(flags.length, 1);
  assert.equal(flags[0]!.ok, false);
  assert.match(flags[0]!.summary ?? "", /Environment Agency/);
});

test("Draft naming a supported issuer produces no attribution flag", async (t) => {
  useProviderEnv(t);
  stubDb(t, [MET_OFFICE_WARNING]);
  mockStrandsInvoke(t, [validProposal()], false);

  const row = await runAssessment({ scenario: "backtest", routeId: "r-A66", at: "2026-03-12T12:00:00Z", engine: "llm", force: true });

  assert.ok(!(row.toolTrace as { tool: string }[]).some((e) => e.tool === "verify:attribution"));
});

test("Rehearsal cached separately; repeat request hits cache with no new write", async (t) => {
  useProviderEnv(t);
  const log = stubDb(t);
  mockStrandsInvoke(t, [validProposal()], false);

  const at = "2026-12-26T15:02:05Z";
  let now = Date.parse(at);
  t.mock.method(Date, "now", () => now++);
  const rehearsal = await runAssessment({ scenario: "backtest", routeId: "r-A66", at, engine: "llm", rehearseFallback: true });
  assert.equal(rehearsal.engine, "scripted");

  const normal = await runAssessment({ scenario: "backtest", routeId: "r-A66", at, engine: "llm" });
  assert.equal(normal.engine, "llm");
  assert.notEqual(normal.id, rehearsal.id, "rehearsal does not shadow the normal run");

  const again = await runAssessment({ scenario: "backtest", routeId: "r-A66", at, engine: "llm" });
  assert.equal(again.id, normal.id, "repeat identical request served from cache");

  assert.equal(log.assessments.length, 2, "cache hit creates no additional row");
  assert.equal(log.audits.length, 2);
});
