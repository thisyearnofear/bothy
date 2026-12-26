import { scoreAt } from "../engine/risk";
import { makeTools, type AgentCtx } from "./tools";
import { scriptedDraft, type ScriptDraft } from "./scripted";
import { llmDraft } from "./llm";
import { strandsDraft } from "./strands";
import { unsupportedIssuers } from "./attribution";
import {
  getAssessment,
  listEvents,
  listIncidents,
  listRoutes,
  logAudit,
  saveAssessment,
} from "../repo";
import type { ScenarioId, ToolCall } from "../../../../packages/shared/src/types";
import type { AssessmentRow } from "../repo";

export interface RunInput {
  scenario: ScenarioId;
  routeId?: string;
  at: string;
  engine: "llm" | "scripted";
  force?: boolean; // bypass the short-term assessment cache
  /** Roadmap §1: rehearse the scripted fallback. When true with engine "llm",
   *  skip the provider chain entirely and run the scripted brain, marking the
   *  trace so the failsafe is visibly exercised even when providers are up. */
  rehearseFallback?: boolean;
  onTrace?: (t: ToolCall) => void; // live trace tap for SSE streaming
}

// Short-TTL cache: identical (scenario, route, at, engine) runs reuse the last
// result instead of re-hitting a rate-limited LLM provider. Key efficiency win
// for the UI (re-renders / double-clicks).
const assessCache = new Map<string, { at: number; a: AssessmentRow }>();
const ASSESS_TTL_MS = 30_000;

/**
 * Hand-rolled agent loop - detect -> retrieve -> reason -> recommend -> act.
 * No LangGraph; a state machine over a small, auditable toolset. The "brain"
 * is a provider chain (free OpenAI-compatible LLMs) with a deterministic
 * scripted fallback; every phase and tool call is audited.
 */
export async function runAssessment(input: RunInput): Promise<AssessmentRow> {
  const cacheKey = `${input.scenario}|${input.routeId ?? "auto"}|${input.at}|${input.engine}|${Boolean(input.rehearseFallback)}`;
  if (!input.force) {
    const hit = assessCache.get(cacheKey);
    if (hit && Date.now() - hit.at < ASSESS_TTL_MS) {
      const trace = Array.isArray(hit.a.toolTrace) ? (hit.a.toolTrace as ToolCall[]) : [];
      for (const entry of trace) input.onTrace?.(entry);
      return hit.a;
    }
  }

  const routes = await listRoutes(input.scenario);
  const events = await listEvents(input.scenario);
  const incidents = await listIncidents(input.scenario);

  const route = input.routeId
    ? routes.find((r) => r.id === input.routeId) ?? routes[0]
    : [...routes].sort((a, b) => scoreAt(b, events, incidents, input.at).score - scoreAt(a, events, incidents, input.at).score)[0];

  // trace tap: every tool call is recorded AND forwarded live (SSE) — the UI
  // shows the code path as it runs, not after the fact.
  const trace: ToolCall[] = [];
  const origPush = trace.push.bind(trace);
  trace.push = (...items: ToolCall[]) => {
    for (const item of items) input.onTrace?.(item);
    return origPush(...items);
  };
  const props: Omit<AgentCtx, "route"> = {
    scenario: input.scenario,
    now: input.at,
    routes,
    events,
    incidents,
    trace,
    render: (r, at) => scoreAt(r, events, incidents, at),
    persist: saveAssessment,
    audit: logAudit,
    loadLiveWeatherSnapshot: async () => {
      const { getLatestLiveWeatherSnapshot } = await import("../repo");
      return getLatestLiveWeatherSnapshot();
    },
  };
  const ctx: AgentCtx = { ...props, route };
  const tools = makeTools(ctx);
  trace.push({ tool: "pipeline:start", args: { scenario: input.scenario, route: route.id, at: input.at }, at: new Date().toISOString(), ok: true, summary: `loop started for ${route.id}` });

  // brain: Strands agent first (hackathon track), then provider chain, else scripted
  const strandsRes = input.engine === "llm" && !input.rehearseFallback ? await strandsDraft(ctx, tools) : null;
  const llmDraftRes = !strandsRes && input.engine === "llm" && !input.rehearseFallback ? await llmDraft(ctx, tools) : null;
  let assessment: AssessmentRow;
  if (strandsRes) {
    trace.push({ tool: "engine:strands", args: { provider: strandsRes.providerId, model: strandsRes.model }, at: new Date().toISOString(), ok: true, summary: `Strands agent completed via ${strandsRes.providerId}.` });
    assessment = await finish(ctx, strandsRes.draft, "llm");
  } else if (llmDraftRes) {
    assessment = await finish(ctx, llmDraftRes, "llm");
  } else {
    if (input.engine === "llm") {
      const reason = input.rehearseFallback
        ? "rehearsal: scripted fallback exercised by request (roadmap §1) — provider chain skipped to prove the failsafe."
        : "provider chain unavailable - using scripted brain (deterministic demo).";
      trace.push({ tool: "engine:fallback", args: { rehearsed: input.rehearseFallback ?? false }, at: new Date().toISOString(), ok: true, summary: reason });
    }
    const draft = await scriptedDraft(ctx, tools);
    assessment = await finish(ctx, draft, "scripted");
  }

  const out = finalize(assessment, trace);
  assessCache.set(cacheKey, { at: Date.now(), a: out });
  return out;
}

// Only a completed, uncached assessment queues a review. Model retries never write.
async function finish(ctx: AgentCtx, draft: ScriptDraft, engine: "llm" | "scripted") {
  const { route } = ctx;
  const r = ctx.render(route, ctx.now);
  const id = `a-${ctx.scenario}-${route.id}-${Date.now()}`;
  const { causal_chain, confidence, responsible_actor, priority } = draft;
  // Attribution check: an issuer named in the draft with no supporting source
  // in the ledger is flagged in the trace for the reviewer — the draft is
  // never rewritten, so the receipt still preserves what the model produced.
  const flags = unsupportedIssuers(ctx.events, r.citations, [draft.draft, ...causal_chain].join("\n"));
  if (flags.length) {
    ctx.trace.push({
      tool: "verify:attribution",
      args: { issuers: flags },
      at: new Date().toISOString(),
      ok: false,
      summary: `Draft names ${flags.join(", ")} with no supporting source in the evidence ledger — flagged for the reviewer.`,
    });
  }
  const created: ToolCall = {
    tool: "create_human_review",
    args: { route_id: route.id, confidence, priority },
    at: new Date().toISOString(),
    ok: true,
    summary: `Created ${id}: ${r.label} ${r.score.toFixed(2)} -> ${responsible_actor}.`,
  };
  await ctx.persist({
    id,
    scenario: ctx.scenario,
    routeId: route.id,
    at: ctx.now,
    score: r.score,
    label: r.label,
    confidence,
    causalChain: causal_chain,
    evidence: r.citations,
    draft: draft.draft,
    responsibleActor: responsible_actor,
    priority,
    status: "pending",
    decisionNote: null,
    decidedAt: null,
    engine,
    toolTrace: [...ctx.trace, created],
    phases: ["detect", "retrieve", "reason", "recommend", "act"],
  });
  ctx.trace.push(created); // SSE streams the write only after it lands
  await ctx.audit(ctx.scenario, "bothy-agent", "create_human_review", `${route.name} -> review queue (${priority}, ${r.label})`);
  const assessment = await getAssessment(id);
  if (!assessment) throw new Error(`assessment ${id} not persisted`);
  // Pending drafts never enter the external notification queue. The human
  // decision endpoint queues subscribers only after approval.
  return assessment;
}

function finalize(a: AssessmentRow, trace: unknown): AssessmentRow {
  return { ...a, toolTrace: trace };
}
