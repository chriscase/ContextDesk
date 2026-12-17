import {
  ARCHIVED_STATUS,
  INVESTIGATION_LABEL_SEARCH_LIMITS,
  INVESTIGATION_LABEL_SEARCH_PAGE_SCHEMA_ID,
  parseInvestigationLabelSearchPage,
  type CaseV1,
  type InvestigationLabelFacetBucketV1,
  type InvestigationLabelSearchPageV1,
  type InvestigationLabelSearchQueryV1,
} from "@cd-collab/contracts";
import { investigationSearchTerms } from "@cd-collab/contracts/investigation-collection";
import {
  CollectionCursorError,
  labelSearchCursorBinding,
  mintInvestigationLabelSearchCursor,
  parseInvestigationLabelSearchCursor,
} from "./collection-cursor.js";
import type { InvestigationCollectionGraphSnapshot } from "./collection-graph.js";
import {
  CollectionQueryError,
  admitsArchived,
  comesAfterCursor,
  compareRecordingOrder,
  matchesFilters,
} from "./collection-query.js";
import { MemoryCaseStore, type Actor, type CaseRow, type CaseStore } from "./store.js";

/**
 * Keep the existing serialized memory boundary and the PostgreSQL transaction.
 * db/sqlite.ts installs serialized methods directly on a MemoryCaseStore, and
 * persists every successful withAtomic call. Read its single captured document
 * through a detached store so a search cannot rewrite any SQLite state.
 */
export async function withLabelSearchSnapshot<T>(
  store: CaseStore,
  read: (view: CaseStore) => Promise<T>,
): Promise<T> {
  if (store instanceof MemoryCaseStore && Object.hasOwn(store, "capture")) {
    const view = new MemoryCaseStore();
    view.restore(await store.capture());
    return read(view);
  }
  return store.withAtomic(() => read(store));
}

// Retain only the first 32 distinct labels. The cutoff can only decrease,
// so a discarded label can never re-enter and every retained count is exact.
function countLabel(top: InvestigationLabelFacetBucketV1[], label: string): boolean {
  const index = top.findIndex((bucket) => bucket.label >= label);
  if (index < 0 && top.length === INVESTIGATION_LABEL_SEARCH_LIMITS.maxFacetTop) return true;
  const bucket = top[index];
  if (bucket?.label === label) {
    bucket.count++;
    return false;
  }
  top.splice(index < 0 ? top.length : index, 0, { label, count: 1 });
  if (top.length <= INVESTIGATION_LABEL_SEARCH_LIMITS.maxFacetTop) return false;
  top.pop();
  return true;
}

export function buildInvestigationLabelSearchPage(input: {
  authorized: readonly CaseRow[];
  query: InvestigationLabelSearchQueryV1;
  actor: Actor;
  isAdmin: boolean;
  canReadPrivate: boolean;
  graph: InvestigationCollectionGraphSnapshot | null;
  labelsFor: (caseId: string) => ReadonlySet<string>;
  toCase: (row: CaseRow) => CaseV1;
}): InvestigationLabelSearchPageV1 {
  const { authorized, query, actor, isAdmin, canReadPrivate, graph, labelsFor, toCase } = input;
  const binding = labelSearchCursorBinding(
    actor.id, isAdmin, canReadPrivate, authorized.map((row) => row.id), query,
  );
  let cursor = null;
  if (query.cursor !== null) {
    try {
      cursor = parseInvestigationLabelSearchCursor(query.cursor);
    } catch (error) {
      if (error instanceof CollectionCursorError) throw new CollectionQueryError(error.code);
      throw error;
    }
    if (cursor.actorId !== binding.actorId || cursor.isAdmin !== binding.isAdmin
      || cursor.queryFingerprint !== binding.queryFingerprint) {
      throw new CollectionQueryError("stale_cursor");
    }
  }

  const terms = investigationSearchTerms(query.q);
  const top: InvestigationLabelFacetBucketV1[] = [];
  let capped = false;
  let hiddenArchivedCount = 0;
  const matching: CaseRow[] = [];
  for (const row of authorized) {
    if (!matchesFilters(row, query, graph, { ignoreArchivedVisibility: true, terms })) continue;
    // An excluded archive contributes exactly the ordinary collection hint.
    if (row.status === ARCHIVED_STATUS && !admitsArchived(query)) {
      hiddenArchivedCount++;
      continue;
    }
    const labels = labelsFor(row.id);
    for (const label of labels) {
      if (countLabel(top, label)) capped = true;
    }
    if (query.label === null || labels.has(query.label)) matching.push(row);
  }
  matching.sort(compareRecordingOrder);
  if (cursor && !matching.some((row) => row.id === cursor.id && row.createdAt === cursor.createdAt)) {
    throw new CollectionQueryError("stale_cursor");
  }
  const following = cursor
    ? matching.filter((row) => comesAfterCursor(row, cursor.createdAt, cursor.id))
    : matching;
  const items = following.slice(0, query.limit);
  const last = items.at(-1);
  return parseInvestigationLabelSearchPage({
    schemaId: INVESTIGATION_LABEL_SEARCH_PAGE_SCHEMA_ID,
    label: query.label,
    items: items.map(toCase),
    nextCursor: last && following.length > query.limit
      ? mintInvestigationLabelSearchCursor({ ...binding, createdAt: last.createdAt, id: last.id })
      : null,
    hiddenArchivedCount,
    labelFacet: { state: "complete", top, capped },
  });
}
