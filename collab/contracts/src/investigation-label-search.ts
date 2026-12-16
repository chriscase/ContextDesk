/**
 * Browser-safe read contract for cross-investigation evidence label search
 * (Goal 11, docs/goals/11-CROSS-INVESTIGATION-LABEL-SEARCH.md).
 *
 * This is an opt-in sibling of the investigation collection query. It keeps
 * every ordinary collection filter with the same meaning and adds one exact,
 * case-sensitive evidence label. Label text uses Goal 10's canonical parser,
 * so there is no second label truth and no folding or fuzzy matching.
 *
 * The query travels as a JSON request body (never a URL), and the response is
 * a page of investigations plus one label facet. Cursor minting, fingerprints
 * and authorization stay server-only; the browser checks only the envelope.
 */
import { parseCase, type CaseV1 } from "./case.js";
import { parseEvidenceLabel } from "./evidence-labels.js";
import {
  INVESTIGATION_COLLECTION_LIMITS,
  INVESTIGATION_COLLECTION_QUERY_SCHEMA_ID,
  parseInvestigationCollectionQuery,
  type InvestigationCollectionQueryV1,
} from "./investigation-collection-browser.js";
import { ContractViolation, checkObject, f, type ObjectShape } from "./parse.js";

export const INVESTIGATION_LABEL_SEARCH_QUERY_SCHEMA_ID =
  "cd-collab.investigation_label_search_query.v1" as const;
export const INVESTIGATION_LABEL_SEARCH_PAGE_SCHEMA_ID =
  "cd-collab.investigation_label_search_page.v1" as const;

/** Protected read route. POST only so label text never enters a URL or log line. */
export const INVESTIGATION_LABEL_SEARCH_PATH = "/api/cases/label-search" as const;

/** Error codes a 400 response may carry in `{ error }`. */
export const INVESTIGATION_LABEL_SEARCH_ERRORS = [
  "invalid_query",
  "malformed_cursor",
  "stale_cursor",
] as const;
export type InvestigationLabelSearchErrorV1 = (typeof INVESTIGATION_LABEL_SEARCH_ERRORS)[number];

export const INVESTIGATION_LABEL_SEARCH_LIMITS = {
  defaultLimit: INVESTIGATION_COLLECTION_LIMITS.defaultLimit,
  maxLimit: INVESTIGATION_COLLECTION_LIMITS.maxLimit,
  /** Same cap as every collection facet family. */
  maxFacetTop: INVESTIGATION_COLLECTION_LIMITS.maxFacetTop,
} as const;

type CollectionFilters = Omit<InvestigationCollectionQueryV1, "schemaId">;

/** Every collection filter, plus one exact label or null for "no label selected". */
export interface InvestigationLabelSearchQueryV1 extends CollectionFilters {
  schemaId: typeof INVESTIGATION_LABEL_SEARCH_QUERY_SCHEMA_ID;
  label: string | null;
}

export interface InvestigationLabelFacetBucketV1 {
  /** Exact label text, valid under parseEvidenceLabel. */
  label: string;
  /** Distinct readable investigations carrying the label under the other active filters. */
  count: number;
}

/**
 * `complete`: buckets are ascending by exact code-unit order, at most
 * maxFacetTop of them; `capped` says more labels exist than are listed.
 * `unavailable`: the server could not compute complete counts within its
 * bounded read. It never sends partial counts.
 */
export type InvestigationLabelFacetV1 =
  | { state: "complete"; top: InvestigationLabelFacetBucketV1[]; capped: boolean }
  | { state: "unavailable" };

export interface InvestigationLabelSearchPageV1 {
  schemaId: typeof INVESTIGATION_LABEL_SEARCH_PAGE_SCHEMA_ID;
  /** Echo of the normalized selected label, so clients can fence late pages. */
  label: string | null;
  items: CaseV1[];
  nextCursor: string | null;
  /** Same meaning as the ordinary collection page; never label-specific. */
  hiddenArchivedCount: number;
  labelFacet: InvestigationLabelFacetV1;
}

const impactIdentityShape: ObjectShape = {
  productName: f.req(f.str),
  version: f.req(f.str),
  build: f.req(f.str),
  component: f.req(f.str),
  environment: f.req(f.str),
};

const queryShape: ObjectShape = {
  schemaId: f.req(f.en(INVESTIGATION_LABEL_SEARCH_QUERY_SCHEMA_ID)),
  label: f.optNul(f.nstr),
  q: f.opt(f.str),
  status: f.opt(f.arr(f.nstr)),
  includeArchived: f.opt(f.bool),
  entityId: f.optNul(f.nstr),
  impactIdentity: f.optNul(f.obj(impactIdentityShape)),
  contributorId: f.optNul(f.nstr),
  recordedFrom: f.optNul(f.nstr),
  recordedTo: f.optNul(f.nstr),
  cursor: f.optNul(f.str),
  limit: f.opt(f.u64),
};

const bucketShape: ObjectShape = {
  label: f.req(f.nstr),
  count: f.req(f.u64),
};

const completeFacetShape: ObjectShape = {
  state: f.req(f.en("complete")),
  top: f.req(f.arr(f.obj(bucketShape))),
  capped: f.req(f.bool),
};

const unavailableFacetShape: ObjectShape = {
  state: f.req(f.en("unavailable")),
};

const pageShape: ObjectShape = {
  schemaId: f.req(f.en(INVESTIGATION_LABEL_SEARCH_PAGE_SCHEMA_ID)),
  label: f.nul(f.nstr),
  // Placeholder only: each item is replaced with `{}` before checkObject and
  // then parsed with parseCase, so this module cannot drift from CaseV1.
  items: f.req(f.arr(f.obj({}))),
  nextCursor: f.nul(f.str),
  hiddenArchivedCount: f.req(f.u64),
  // Checked separately: the facet is a tagged union.
  labelFacet: f.req(f.obj({})),
};

const OPAQUE_CURSOR_RE = /^[A-Za-z0-9_-]{8,4096}$/;

function requirePlainObject(path: string, raw: unknown): Record<string, unknown> {
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) {
    throw new ContractViolation(path, "expected object");
  }
  return raw as Record<string, unknown>;
}

function rethrowAt(prefix: string, error: unknown): never {
  if (error instanceof ContractViolation) {
    const suffix = error.path.startsWith("$") ? error.path.slice(1) : `.${error.path}`;
    throw new ContractViolation(`${prefix}${suffix}`, error.detail);
  }
  throw error;
}

/**
 * Deny-unknown parse. Collection filters are validated by the collection
 * parser itself, so both queries accept and normalize them identically.
 */
export function parseInvestigationLabelSearchQuery(raw: unknown): InvestigationLabelSearchQueryV1 {
  const record = requirePlainObject("$", raw);
  checkObject("$", queryShape, raw);
  const label = record.label == null ? null : parseEvidenceLabel(record.label, "$.label");
  const { schemaId: _schemaId, label: _label, ...filters } = record;
  const collection = parseInvestigationCollectionQuery({
    ...filters,
    schemaId: INVESTIGATION_COLLECTION_QUERY_SCHEMA_ID,
  });
  const { schemaId: _collectionSchemaId, ...normalized } = collection;
  return { schemaId: INVESTIGATION_LABEL_SEARCH_QUERY_SCHEMA_ID, label, ...normalized };
}

function parseLabelFacet(raw: unknown): InvestigationLabelFacetV1 {
  const record = requirePlainObject("$.labelFacet", raw);
  if (record.state === "unavailable") {
    checkObject("$.labelFacet", unavailableFacetShape, raw);
    return { state: "unavailable" };
  }
  checkObject("$.labelFacet", completeFacetShape, raw);
  const facet = raw as { top: InvestigationLabelFacetBucketV1[]; capped: boolean };
  if (facet.top.length > INVESTIGATION_LABEL_SEARCH_LIMITS.maxFacetTop) {
    throw new ContractViolation(
      "$.labelFacet.top",
      `expected at most ${INVESTIGATION_LABEL_SEARCH_LIMITS.maxFacetTop} buckets`,
    );
  }
  let previous: string | null = null;
  const top = facet.top.map((bucket, index) => {
    const path = `$.labelFacet.top[${index}]`;
    const label = parseEvidenceLabel(bucket.label, `${path}.label`);
    if (bucket.count < 1) throw new ContractViolation(`${path}.count`, "expected a positive count");
    // Exact code-unit order (not locale order), strictly ascending: no duplicates.
    if (previous !== null && !(previous < label)) {
      throw new ContractViolation(`${path}.label`, "buckets must be unique and in exact ascending order");
    }
    previous = label;
    return { label, count: bucket.count };
  });
  return { state: "complete", top, capped: facet.capped };
}

export function parseInvestigationLabelSearchPage(raw: unknown): InvestigationLabelSearchPageV1 {
  const record = requirePlainObject("$", raw);
  if (!Array.isArray(record.items)) throw new ContractViolation("$.items", "expected array");
  checkObject("$", pageShape, {
    ...record,
    items: record.items.map(() => ({})),
    labelFacet: typeof record.labelFacet === "object" && record.labelFacet !== null ? {} : record.labelFacet,
  });
  if (record.items.length > INVESTIGATION_LABEL_SEARCH_LIMITS.maxLimit) {
    throw new ContractViolation("$.items", `expected at most ${INVESTIGATION_LABEL_SEARCH_LIMITS.maxLimit} items`);
  }
  const label = record.label === null ? null : parseEvidenceLabel(record.label, "$.label");
  const seen = new Set<string>();
  const items = record.items.map((item, index) => {
    let parsed: CaseV1;
    try {
      parsed = parseCase(item);
    } catch (error) {
      rethrowAt(`$.items[${index}]`, error);
    }
    if (seen.has(parsed.id)) throw new ContractViolation(`$.items[${index}].id`, "duplicate case identity");
    seen.add(parsed.id);
    return parsed;
  });
  const nextCursor = record.nextCursor as string | null;
  if (nextCursor !== null && !OPAQUE_CURSOR_RE.test(nextCursor)) {
    throw new ContractViolation("$.nextCursor", "expected a bounded opaque cursor");
  }
  return {
    schemaId: INVESTIGATION_LABEL_SEARCH_PAGE_SCHEMA_ID,
    label,
    items,
    nextCursor,
    hiddenArchivedCount: record.hiddenArchivedCount as number,
    labelFacet: parseLabelFacet(record.labelFacet),
  };
}
