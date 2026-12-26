import type { EvidenceCitation, SignalEvent } from "../../../../packages/shared/src/types";

// UK warning issuers a draft might name. The A6108 retest showed the model
// guessing "Met Office" for an Environment Agency flood warning because the
// tool surface never named the real issuer. Keep in step with the citation
// check in provenanceGuard; extend when a new issuer enters the ledger.
const ISSUERS: { label: string; pattern: RegExp }[] = [
  { label: "Met Office", pattern: /met office/i },
  { label: "Environment Agency", pattern: /environment agency|\bEA\b/i },
  { label: "Natural Resources Wales", pattern: /natural resources wales/i },
  { label: "Natural Resources Scotland", pattern: /natural resources scotland/i },
  { label: "SEPA", pattern: /\bsepa\b/i },
  { label: "National Highways", pattern: /national highways|highways england/i },
  { label: "DfT", pattern: /\bdft\b|department for transport/i },
];

/** Issuer names asserted in the draft text that no evidence source supports.
 *  Non-empty means the draft misattributes a warning — surfaced to the
 *  reviewer via the tool trace, never silently rewritten. */
export function unsupportedIssuers(
  events: SignalEvent[],
  citations: EvidenceCitation[],
  text: string
): string[] {
  const sources = [...events.map((e) => e.source), ...citations.map((c) => c.source)];
  return ISSUERS.filter((i) => i.pattern.test(text) && !sources.some((s) => i.pattern.test(s))).map(
    (i) => i.label
  );
}
