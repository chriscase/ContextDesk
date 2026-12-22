import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import {
  selectResourceView,
  useInvestigationLabelSearch,
  useInvestigationRuntime,
  type InvestigationCollectionQueryInput,
  type InvestigationCollectionQueryV1,
  type InvestigationLabelSearchQueryInput,
  type ResourceView,
  type InvestigationCollectionPageV1,
} from "../runtime/public.js";
import {
  DEFAULT_COLLECTION_QUERY,
  type CollectionQueryLocation,
} from "../../app-location.js";

export { CollectionDiscoveryFilters } from "./CollectionDiscoveryFilters.js";
export type { CollectionDiscoveryFiltersProps } from "./CollectionDiscoveryFilters.js";
export {
  activeCollectionFilters,
  collectionEmptyMessage,
  collectionQueryWithoutFilter,
  shareableCollectionQuery,
  impactIdentityLabel,
  RECORDED_RANGE_UTC_NOTE,
  shareableQueryNarrows,
} from "./collection-discovery.js";

export interface InvestigationCollectionQueryPresentation {
  readonly enabled: boolean;
  readonly input: InvestigationCollectionQueryInput;
  readonly view: ResourceView<InvestigationCollectionPageV1>;
  /** Restart notice for this location only. Null while a different query is still published. */
  readonly cursorRestartNotice: string | null;
  readonly refresh: () => void;
  /** Continue with the server-issued cursor without changing shell location. */
  readonly nextPage: () => void;
}

const CONTRACT_DEFAULT_COLLECTION_LIMIT = 50;

function inputForLocation(query: CollectionQueryLocation): InvestigationCollectionQueryInput {
  return Object.freeze({
    q: query.q,
    status: [...query.status],
    includeArchived: query.includeArchived,
    entityId: query.entityId,
    impactIdentity: query.impactIdentity,
    contributorId: query.contributorId,
    recordedFrom: query.recordedFrom,
    recordedTo: query.recordedTo,
  });
}

/** Mirrors the Runtime contract's canonical query key with only cursor removed. */
function canonicalCollectionBaseKey(input: InvestigationCollectionQueryInput): string {
  const impactIdentity = input.impactIdentity ?? null;
  return JSON.stringify({
    q: (input.q ?? "").trim(),
    status: [...(input.status ?? [])].sort(),
    includeArchived: input.includeArchived ?? false,
    entityId: input.entityId ?? null,
    impactIdentity: impactIdentity === null
      ? null
      : {
          productName: impactIdentity.productName.trim(),
          version: impactIdentity.version.trim(),
          build: impactIdentity.build.trim(),
          component: impactIdentity.component.trim(),
          environment: impactIdentity.environment.trim(),
        },
    contributorId: input.contributorId ?? null,
    recordedFrom: input.recordedFrom ?? null,
    recordedTo: input.recordedTo ?? null,
    limit: input.limit === undefined || input.limit === 0
      ? CONTRACT_DEFAULT_COLLECTION_LIMIT
      : input.limit,
  });
}

/** True only when the runtime request is already this location's query. */
function locationOwnsCollection(
  activeQuery: InvestigationCollectionQueryV1 | null,
  inputKey: string,
): boolean {
  return activeQuery !== null && canonicalCollectionBaseKey(activeQuery) === inputKey;
}

/**
 * Binds shell-owned list query state to the additive public Runtime V1 seam.
 * Strategies decide how to render the returned page and may fall back to the
 * legacy list when `enabled` is false; this helper never constructs URLs or
 * grants authority.
 */
export function useInvestigationCollectionQuery(
  locationQuery: CollectionQueryLocation | undefined,
): InvestigationCollectionQueryPresentation {
  const runtime = useInvestigationRuntime();
  const query = locationQuery ?? DEFAULT_COLLECTION_QUERY;
  const input = useMemo(() => inputForLocation(query), [
    query.contributorId,
    query.entityId,
    query.impactIdentity,
    query.includeArchived,
    query.q,
    query.recordedFrom,
    query.recordedTo,
    query.status,
  ]);
  const inputKey = useMemo(() => canonicalCollectionBaseKey(input), [input]);
  const inputKeyRef = useRef(inputKey);
  inputKeyRef.current = inputKey;
  const command = runtime.commands.queryInvestigations;
  const enabled = locationQuery !== undefined && command !== undefined && command !== null;
  const activeCollectionQuery = runtime.resources.investigationCollectionQuery;
  const queryMatches = locationOwnsCollection(activeCollectionQuery, inputKey);
  const view = !enabled
    ? { availability: "idle" } as const
    : queryMatches
      ? selectResourceView(runtime.resources.investigationCollection)
      : { availability: "loading" } as const;
  const continuationPendingRef = useRef(false);
  const pendingInputKeyRef = useRef(inputKey);
  const requestedInputKeyRef = useRef<string | null>(null);
  const inactiveRef = useRef(!enabled);
  const activeCursor = activeCollectionQuery?.cursor ?? null;
  const collectionStatus = runtime.resources.investigationCollection.status;
  const activeQueryRef = useRef(runtime.resources.investigationCollectionQuery);
  activeQueryRef.current = runtime.resources.investigationCollectionQuery;

  useEffect(() => {
    if (!enabled || pendingInputKeyRef.current !== inputKey) {
      continuationPendingRef.current = false;
      pendingInputKeyRef.current = inputKey;
      return;
    }
    if (
      continuationPendingRef.current
      && activeCursor !== null
      && (collectionStatus === "ready" || collectionStatus === "failed")
    ) {
      continuationPendingRef.current = false;
    }
  }, [activeCursor, collectionStatus, enabled, inputKey]);

  const nextPage = useMemo(() => {
    if (!enabled || command === undefined || command === null) {
      return () => undefined;
    }
    return () => {
      if (inputKeyRef.current !== inputKey) return;
      const activeQuery = activeQueryRef.current;
      if (!locationOwnsCollection(activeQuery, inputKey)) return;
      const retryAvailable =
        view.availability === "available"
        && view.refresh === "failed"
        && activeQuery !== null
        && activeQuery.cursor === view.value.nextCursor
        && canonicalCollectionBaseKey(activeQuery) === inputKey;
      if (continuationPendingRef.current && !retryAvailable) return;
      if (view.availability !== "available" || view.value.nextCursor === null || view.refresh === "loading") return;
      continuationPendingRef.current = true;
      if (retryAvailable) {
        runtime.refresh.investigationCollection();
        return;
      }
      void command(Object.freeze({ ...input, cursor: view.value.nextCursor }));
    };
  }, [command, enabled, input, inputKey, runtime.refresh.investigationCollection, view]);

  useEffect(() => {
    if (!enabled || command === undefined || command === null) {
      requestedInputKeyRef.current = null;
      inactiveRef.current = true;
      return;
    }
    if (requestedInputKeyRef.current === inputKey) return;
    requestedInputKeyRef.current = inputKey;
    const reentering = inactiveRef.current;
    inactiveRef.current = false;
    const activeQuery = activeQueryRef.current;
    if (
      reentering
      && activeQuery !== null
      && activeQuery.cursor === null
      && canonicalCollectionBaseKey(activeQuery) === inputKey
    ) {
      runtime.refresh.investigationCollection();
      return;
    }
    command(input);
  }, [command, enabled, input, inputKey, runtime.refresh.investigationCollection]);

  return {
    enabled,
    input,
    view,
    cursorRestartNotice: queryMatches ? runtime.resources.investigationCollectionNotice : null,
    refresh: enabled && command !== undefined && command !== null
      ? () => {
          if (inputKeyRef.current !== inputKey) return;
          const activeQuery = activeQueryRef.current;
          if (!locationOwnsCollection(activeQuery, inputKey)) return;
          if (view.availability === "available" && view.refresh === "loading") return;
          if (
            view.availability === "available"
            && view.refresh === "failed"
            && activeQuery?.cursor === view.value.nextCursor
            && canonicalCollectionBaseKey(activeQuery) === inputKey
          ) {
            runtime.refresh.investigationCollection();
          } else if (activeQuery?.cursor) {
            void command(input);
          } else {
            runtime.refresh.investigationCollection();
          }
        }
      : () => undefined,
    nextPage,
  };
}

/** Label selection belongs to this readable collection only, never to shell location. */
export function useStrategyLabelSearch(
  strategy: "investigation-first" | "keystone" | null,
  collection: InvestigationCollectionQueryPresentation,
) {
  const { presentationScopeKey, identity, capabilities } = useInvestigationRuntime();
  const { canRead, canReadPrivate } = capabilities;
  const enabled = strategy !== null && collection.enabled;
  const owner = JSON.stringify([strategy, presentationScopeKey, identity.id, canReadPrivate, canRead, enabled]);
  const scopeKey = JSON.stringify([owner, canonicalCollectionBaseKey(collection.input)]);
  type Selection = Pick<InvestigationLabelSearchQueryInput, "label"> | null;
  const [search, setSearch] = useState<{
    owner: string;
    scopeKey: string;
    selection: Selection;
    denied: boolean;
  }>({ owner, scopeKey, selection: null, denied: false });

  const selection = search.owner === owner ? search.selection : null;
  const query = selection === null ? null : { ...collection.input, label: selection.label };
  const controller = useInvestigationLabelSearch({ scopeKey, enabled, canRead, query });
  const denied = controller.status === "denied" || (search.owner === owner && search.denied);

  // Reset before committing children, even on A → B → A. Filter changes keep
  // the selected label. A server denial stays closed until authority changes.
  if (search.scopeKey !== scopeKey || search.denied !== denied) {
    setSearch({ owner, scopeKey, selection: denied ? null : selection, denied });
  }

  // The control remounts its editor or Clear button on filter changes. Keep
  // that autofocus from interrupting a user typing in an ordinary filter.
  const filtersRef = useRef<HTMLDivElement>(null);
  const focus = useRef<{ owner: string; target: HTMLElement } | null>(null);
  useLayoutEffect(() => {
    const previous = focus.current;
    focus.current = null;
    if (previous?.owner === owner && previous.target.isConnected) previous.target.focus();
    return () => {
      const target = document.activeElement;
      if (target instanceof HTMLElement && filtersRef.current?.contains(target)) {
        focus.current = { owner, target };
      }
    };
  }, [owner, scopeKey]);

  function onQueryChange(next: Selection) {
    // A retained facet, submit or clear belongs to exactly one editor.
    setSearch(current => current === search ? { ...current, selection: next } : current);
  }

  return {
    filtersRef,
    control: enabled && !denied ? { scopeKey, query, controller, onQueryChange } : null,
    selected: !denied && query?.label != null,
  };
}
