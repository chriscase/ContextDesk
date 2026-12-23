import {
  INVESTIGATION_LABEL_SEARCH_QUERY_SCHEMA_ID,
  parseInvestigationLabelSearchQuery,
  type InvestigationLabelSearchPageV1,
  type InvestigationLabelSearchQueryV1,
} from "@cd-collab/contracts/investigation-label-search";
import { useEffect, useLayoutEffect, useMemo, useState } from "react";
import {
  investigationGateway,
  investigationLabelSearchGateway,
  type InvestigationCollectionQueryInput,
} from "../gateway.js";
import type { InvestigationLabelSearchController } from "../types.js";
import { RequestSlot } from "./request-slot.js";

/** Presentation supplies filters. Only this controller can continue a page. */
export interface InvestigationLabelSearchQueryInput
  extends Omit<InvestigationCollectionQueryInput, "cursor"> {
  readonly label: string | null;
}

export interface UseInvestigationLabelSearchOptions {
  /** Rotate on identity or authority changes, including private evidence access. */
  readonly scopeKey: string;
  readonly enabled: boolean;
  readonly canRead: boolean;
  /** Null is idle. A query with label: null reads the unselected facet. */
  readonly query: InvestigationLabelSearchQueryInput | null;
}

interface SearchScope {
  readonly scopeKey: string;
  readonly query: InvestigationLabelSearchQueryV1;
}

interface Publication {
  readonly scope: SearchScope;
  readonly state: InvestigationLabelSearchController;
}

function parseBaseQuery(input: InvestigationLabelSearchQueryInput): InvestigationLabelSearchQueryV1 | null {
  try {
    const query = parseInvestigationLabelSearchQuery({
      schemaId: INVESTIGATION_LABEL_SEARCH_QUERY_SCHEMA_ID,
      ...input,
    });
    return query.cursor === null ? query : null;
  } catch {
    return null;
  }
}

function appendPage(
  previous: InvestigationLabelSearchPageV1,
  page: InvestigationLabelSearchPageV1,
): InvestigationLabelSearchPageV1 {
  const seen = new Set(previous.items.map(({ id }) => id));
  // Only server-ordered cases accumulate. Facets and archive counts describe
  // the server's latest authorized view, never a sum over pages.
  const items = [...previous.items, ...page.items.filter(({ id }) => !seen.has(id))];
  Object.freeze(items);
  return { ...page, items };
}

const loading = Object.freeze({ status: "loading", loadMore: null, retry: null } as const);

export function useInvestigationLabelSearch({
  scopeKey,
  enabled,
  canRead,
  query,
}: UseInvestigationLabelSearchOptions): InvestigationLabelSearchController {
  const readable = canRead && scopeKey.length > 0;
  const parsed = enabled && readable && query !== null ? parseBaseQuery(query) : null;
  // The normalized key lives only in this mount. A new object on each scope
  // transition distinguishes A → B → A without ref writes during render.
  const queryKey = JSON.stringify(parsed);
  const scope = useMemo<SearchScope | null>(
    () => parsed === null ? null : { scopeKey, query: parsed },
    [scopeKey, queryKey],
  );
  const [requests] = useState(() => new RequestSlot<SearchScope>());
  const [publication, setPublication] = useState<Publication | null>(null);

  // Revoke captured handlers and abort before the next layout can use them,
  // even when a transport ignores cancellation or the component unmounts.
  useLayoutEffect(() => () => requests.invalidate(), [requests, scope]);

  useEffect(() => {
    if (scope === null) {
      setPublication(null);
      return;
    }
    const active = scope;
    const gateway = investigationLabelSearchGateway(investigationGateway);
    async function read(previous: InvestigationLabelSearchPageV1 | null, restarted: boolean) {
      const token = requests.begin(active);
      const current = () => requests.isCurrent(token);
      const publish = (state: InvestigationLabelSearchController) => {
        setPublication({ scope: active, state });
      };
      const retry = () => {
        if (current()) void read(null, false);
      };
      publish(loading);
      const cursor = previous?.nextCursor ?? null;
      try {
        const result = await gateway.searchInvestigationLabels(
          { ...active.query, cursor },
          { signal: token.signal },
        );
        if (!current()) return;
        if (!result.ok) {
          const { kind } = result.error;
          const cursorFailure = kind === "malformed_cursor" || kind === "stale_cursor";
          if (cursorFailure && cursor !== null && !restarted) {
            void read(null, true);
          } else if (kind === "auth_lost" || kind === "validation") {
            publish({ status: kind === "auth_lost" ? "denied" : "invalid", loadMore: null, retry: null });
          } else {
            const status = cursorFailure || kind === "protocol" ? "malformed" : "transport-failure";
            publish({ status, loadMore: null, retry });
          }
          return;
        }
        if (result.value.label !== active.query.label) {
          publish({ status: "malformed", loadMore: null, retry });
          return;
        }
        const page = previous === null ? result.value : appendPage(previous, result.value);
        const loadMore = () => {
          if (current()) void read(page, restarted);
        };
        publish({
          status: page.items.length === 0 ? "empty" : "ready",
          items: page.items,
          labelFacet: page.labelFacet,
          hiddenArchivedCount: page.hiddenArchivedCount,
          hasMore: page.nextCursor !== null,
          restarted,
          loadMore: page.nextCursor === null ? null : loadMore,
          retry,
        });
      } catch {
        if (current()) publish({ status: "transport-failure", loadMore: null, retry });
      }
    }
    void read(null, false);
  }, [requests, scope]);

  if (!enabled) return { status: "idle", loadMore: null, retry: null };
  if (!readable) return { status: "denied", loadMore: null, retry: null };
  if (query === null) return { status: "idle", loadMore: null, retry: null };
  if (scope === null) return { status: "invalid", loadMore: null, retry: null };
  return publication?.scope === scope ? publication.state : loading;
}
