import { describe, expect, it } from "vitest";
import { ContractViolation } from "./parse.js";
import {
  INVESTIGATION_LABEL_SEARCH_LIMITS,
  INVESTIGATION_LABEL_SEARCH_PAGE_SCHEMA_ID,
  INVESTIGATION_LABEL_SEARCH_PATH,
  INVESTIGATION_LABEL_SEARCH_QUERY_SCHEMA_ID,
  parseInvestigationLabelSearchPage,
  parseInvestigationLabelSearchQuery,
} from "./investigation-label-search.js";
import {
  INVESTIGATION_COLLECTION_QUERY_SCHEMA_ID,
  parseInvestigationCollectionQuery,
} from "./investigation-collection-browser.js";

const CASE_A = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa";
const CASE_B = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb";
const OPAQUE_CURSOR = "eyJzZXJ2ZXJPd25lZCI6dHJ1ZX0";

function caseRow(overrides: Record<string, unknown> = {}) {
  return {
    schemaId: "cd-collab.case.v1",
    id: CASE_A,
    title: "Synthetic checkout investigation",
    problemStatement: "Checkout waits on inventory.",
    affectedParties: "Fixture storefront operators",
    impact: "Synthetic checkout attempts do not complete.",
    scope: "Checkout-to-inventory calls only.",
    openQuestions: [],
    situationVersion: 1,
    investigationContext: null,
    occurredAt: null,
    occurredAtPrecision: "unknown",
    occurredAtZone: "unspecified",
    severity: "medium",
    status: "open",
    legalHold: false,
    retentionClass: "standard",
    participants: [{ identityId: "identity-alice", username: "alice" }],
    createdAt: "2026-12-01T10:00:00.000Z",
    createdBy: "identity-alice",
    ...overrides,
  };
}

function page(overrides: Record<string, unknown> = {}) {
  return {
    schemaId: INVESTIGATION_LABEL_SEARCH_PAGE_SCHEMA_ID,
    label: "disk-full",
    items: [caseRow()],
    nextCursor: null,
    hiddenArchivedCount: 0,
    labelFacet: {
      state: "complete",
      top: [
        { label: "Disk-full", count: 1 },
        { label: "disk-full", count: 2 },
        { label: "réseau", count: 1 },
      ],
      capped: false,
    },
    ...overrides,
  };
}

const violation = (fn: () => unknown) => expect(fn).toThrow(ContractViolation);

describe("investigation label search query", () => {
  it("publishes a POST-only route constant", () => {
    expect(INVESTIGATION_LABEL_SEARCH_PATH).toBe("/api/cases/label-search");
  });

  it("normalizes collection filters exactly like the collection query and keeps the exact label", () => {
    const filters = { q: "  checkout ", status: ["open"], limit: 25, includeArchived: true };
    const parsed = parseInvestigationLabelSearchQuery({
      schemaId: INVESTIGATION_LABEL_SEARCH_QUERY_SCHEMA_ID,
      label: "Disk-full",
      ...filters,
    });
    const { schemaId: _ignored, ...collection } = parseInvestigationCollectionQuery({
      schemaId: INVESTIGATION_COLLECTION_QUERY_SCHEMA_ID,
      ...filters,
    });
    expect(parsed).toEqual({ schemaId: INVESTIGATION_LABEL_SEARCH_QUERY_SCHEMA_ID, label: "Disk-full", ...collection });
  });

  it("defaults to no label and the collection page size", () => {
    const parsed = parseInvestigationLabelSearchQuery({ schemaId: INVESTIGATION_LABEL_SEARCH_QUERY_SCHEMA_ID });
    expect(parsed.label).toBeNull();
    expect(parsed.limit).toBe(INVESTIGATION_LABEL_SEARCH_LIMITS.defaultLimit);
  });

  it("keeps case variants and non-ASCII labels exactly as sent", () => {
    for (const label of ["disk-full", "Disk-full", "réseau"]) {
      expect(parseInvestigationLabelSearchQuery({ schemaId: INVESTIGATION_LABEL_SEARCH_QUERY_SCHEMA_ID, label }).label).toBe(label);
    }
  });

  it("rejects untrimmed, empty, oversized and multi-line labels instead of folding them", () => {
    for (const label of [" disk-full", "disk-full ", "", "x".repeat(121), "a b"]) {
      violation(() => parseInvestigationLabelSearchQuery({ schemaId: INVESTIGATION_LABEL_SEARCH_QUERY_SCHEMA_ID, label }));
    }
  });

  it("rejects unknown keys, the collection schema id, and invalid collection filters", () => {
    violation(() => parseInvestigationLabelSearchQuery({ schemaId: INVESTIGATION_LABEL_SEARCH_QUERY_SCHEMA_ID, labels: ["x"] }));
    violation(() => parseInvestigationLabelSearchQuery({ schemaId: INVESTIGATION_COLLECTION_QUERY_SCHEMA_ID }));
    violation(() => parseInvestigationLabelSearchQuery({ schemaId: INVESTIGATION_LABEL_SEARCH_QUERY_SCHEMA_ID, status: ["bogus"] }));
    violation(() => parseInvestigationLabelSearchQuery({ schemaId: INVESTIGATION_LABEL_SEARCH_QUERY_SCHEMA_ID, limit: 101 }));
    violation(() => parseInvestigationLabelSearchQuery({ schemaId: INVESTIGATION_LABEL_SEARCH_QUERY_SCHEMA_ID, cursor: "no spaces allowed" }));
  });
});

describe("investigation label search page", () => {
  it("accepts a complete facet in exact code-unit order", () => {
    const parsed = parseInvestigationLabelSearchPage(page({ nextCursor: OPAQUE_CURSOR }));
    expect(parsed.items.map((item) => item.id)).toEqual([CASE_A]);
    expect(parsed.labelFacet).toEqual(page().labelFacet);
  });

  it("accepts an unavailable facet with no counts", () => {
    expect(parseInvestigationLabelSearchPage(page({ labelFacet: { state: "unavailable" } })).labelFacet)
      .toEqual({ state: "unavailable" });
    violation(() => parseInvestigationLabelSearchPage(page({ labelFacet: { state: "unavailable", top: [] } })));
  });

  it("rejects unsorted, duplicate, zero-count and over-cap buckets", () => {
    const bucket = (label: string, count = 1) => ({ label, count });
    const facet = (top: unknown[]) => page({ labelFacet: { state: "complete", top, capped: true } });
    violation(() => parseInvestigationLabelSearchPage(facet([bucket("b"), bucket("a")])));
    violation(() => parseInvestigationLabelSearchPage(facet([bucket("a"), bucket("a")])));
    violation(() => parseInvestigationLabelSearchPage(facet([bucket("a", 0)])));
    const many = Array.from({ length: INVESTIGATION_LABEL_SEARCH_LIMITS.maxFacetTop + 1 }, (_, i) => bucket(`l${String(i).padStart(3, "0")}`));
    violation(() => parseInvestigationLabelSearchPage(facet(many)));
  });

  it("rejects duplicate cases, bad cursors, unknown keys and invalid echoed labels", () => {
    violation(() => parseInvestigationLabelSearchPage(page({ items: [caseRow(), caseRow()] })));
    expect(parseInvestigationLabelSearchPage(page({ items: [caseRow(), caseRow({ id: CASE_B })] })).items).toHaveLength(2);
    violation(() => parseInvestigationLabelSearchPage(page({ nextCursor: "short" })));
    violation(() => parseInvestigationLabelSearchPage(page({ facets: {} })));
    violation(() => parseInvestigationLabelSearchPage(page({ label: " padded" })));
  });
});
