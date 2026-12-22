import {
  COLLAB_CSRF_HEADER,
  COLLAB_CSRF_HEADER_VALUE,
} from "@cd-collab/contracts/admin";
import {
  INVESTIGATION_LABEL_SEARCH_PAGE_SCHEMA_ID,
  INVESTIGATION_LABEL_SEARCH_QUERY_SCHEMA_ID,
  parseInvestigationLabelSearchPage,
  parseInvestigationLabelSearchQuery,
} from "@cd-collab/contracts/investigation-label-search";
import { act, cleanup, render, renderHook, waitFor } from "@testing-library/react";
import { useLayoutEffect } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AUTH_LOST_EVENT } from "../../../protected-api.js";
import { investigationGateway, investigationLabelSearchGateway } from "../gateway.js";
import {
  InvestigationRuntimeProvider,
  useInvestigationLabelSearch,
  useInvestigationRuntime,
  type InvestigationLabelSearchController,
  type InvestigationLabelSearchPageV1,
  type UseInvestigationLabelSearchOptions,
} from "../public.js";
import {
  createDeferred,
  createInvestigationGatewayDouble,
  createInvestigationLabelSearchGatewayDouble,
  gatewayOk,
  makeCaseList,
  makePopulatedCase,
  makeSparseImportedCase,
  type GatewayResult,
} from "../testkit/index.js";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const label = "Réseau / Synthetic?exact=Case";
const cursor = "opaque_page_two";
const base = {
  scopeKey: "actor-a:reader:private",
  canRead: true,
  enabled: true,
  query: { label, q: "checkout", limit: 4 },
} satisfies UseInvestigationLabelSearchOptions;
const query = parseInvestigationLabelSearchQuery({
  schemaId: INVESTIGATION_LABEL_SEARCH_QUERY_SCHEMA_ID,
  ...base.query,
});
const options = () => ({ signal: new AbortController().signal });
const loading = { status: "loading", loadMore: null, retry: null };
type PageResult = GatewayResult<InvestigationLabelSearchPageV1>;

function page(overrides: Partial<InvestigationLabelSearchPageV1> = {}) {
  return parseInvestigationLabelSearchPage({
    schemaId: INVESTIGATION_LABEL_SEARCH_PAGE_SCHEMA_ID,
    label,
    items: [makePopulatedCase()],
    labelFacet: { state: "complete", top: [{ label, count: 7 }], capped: true },
    hiddenArchivedCount: 3,
    nextCursor: cursor,
    ...overrides,
  });
}

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json", "cache-control": "no-store" },
  });
}

function mockSearch() {
  const { searchInvestigationLabels } = createInvestigationLabelSearchGatewayDouble();
  vi.spyOn(investigationGateway, "searchInvestigationLabels").mockImplementation(searchInvestigationLabels);
  return searchInvestigationLabels;
}

describe("protected label search gateway", () => {
  it("sends only parser output in one protected JSON POST and accepts a no-store page", async () => {
    const input = { ...query, q: "  checkout  ", cursor, limit: 0 };
    const expected = page({ nextCursor: null });
    const fetch = vi.spyOn(globalThis, "fetch").mockResolvedValue(json(expected));
    const { signal } = options();
    const result = await investigationGateway.searchInvestigationLabels(input, { signal });
    expect(fetch).toHaveBeenCalledTimes(1);
    const [path, init] = fetch.mock.calls[0]!;
    expect(path).toBe("/api/cases/label-search");
    expect(init).toMatchObject({
      method: "POST", credentials: "same-origin", cache: "no-store", redirect: "error", signal,
    });
    const headers = new Headers(init?.headers);
    expect(headers.get("content-type")).toBe("application/json");
    expect(headers.get(COLLAB_CSRF_HEADER)).toBe(COLLAB_CSRF_HEADER_VALUE);
    expect(JSON.parse(String(init?.body))).toEqual(parseInvestigationLabelSearchQuery(input));
    expect(result).toEqual(gatewayOk(expected));
    expect(result.ok && Object.isFrozen(result.value.labelFacet)).toBe(true);
  });

  it("rejects invalid or unknown input and pre-aborted reads without fetching", async () => {
    const fetch = vi.spyOn(globalThis, "fetch").mockResolvedValue(json(page()));
    for (const input of [{ ...query, label: " padded" }, { ...query, extra: "unknown" }]) {
      expect(await investigationGateway.searchInvestigationLabels(input, options()))
        .toEqual({ ok: false, error: { kind: "validation", status: 400 } });
    }
    const controller = new AbortController();
    controller.abort();
    expect(await investigationGateway.searchInvestigationLabels(query, { signal: controller.signal }))
      .toEqual({ ok: false, error: { kind: "aborted" } });
    expect(fetch).not.toHaveBeenCalled();
  });

  it.each(["stale_cursor", "malformed_cursor", "invalid_query"])("classifies a 400 %s", async (error) => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(json({ error }, 400));
    expect(await investigationGateway.searchInvestigationLabels({ ...query, cursor }, options()))
      .toEqual({ ok: false, error: error === "invalid_query" ? { kind: "validation", status: 400 } : { kind: error } });
  });

  it.each([401, 403])("honors %i ahead of any cursor code and sends the protected auth event", async (status) => {
    const response = json({ error: "stale_cursor" }, status);
    vi.spyOn(globalThis, "fetch").mockResolvedValue(response);
    const listener = vi.fn();
    window.addEventListener(AUTH_LOST_EVENT, listener);
    try {
      expect(await investigationGateway.searchInvestigationLabels(query, options()))
        .toEqual({ ok: false, error: { kind: "auth_lost", status } });
      expect(response.bodyUsed).toBe(false);
      expect(listener).toHaveBeenCalledTimes(1);
    } finally {
      window.removeEventListener(AUTH_LOST_EVENT, listener);
    }
  });

  it("bounds malformed pages and mismatched exact-label echoes without returning payloads", async () => {
    vi.spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(json({ ...page(), labelFacet: { state: "complete", top: [] } }))
      .mockResolvedValueOnce(json(page({ label: label.toLowerCase() })));
    for (const reason of ["contract", "identity"]) {
      expect(await investigationGateway.searchInvestigationLabels(query, options()))
        .toEqual({ ok: false, error: { kind: "protocol", reason } });
    }
  });

  it("reports unsupported without requesting either ordinary collection", async () => {
    const fetch = vi.spyOn(globalThis, "fetch").mockResolvedValue(json(page()));
    const queryInvestigations = vi.fn();
    const legacy = createInvestigationGatewayDouble({ queryInvestigations });
    const resolver = investigationLabelSearchGateway(legacy);
    expect(await resolver.searchInvestigationLabels(query, options()))
      .toEqual({ ok: false, error: { kind: "unsupported" } });
    expect(legacy.listInvestigations).not.toHaveBeenCalled();
    expect(queryInvestigations).not.toHaveBeenCalled();
    expect(fetch).not.toHaveBeenCalled();
  });
});

describe("useInvestigationLabelSearch through Runtime public", () => {
  it("uses the provider's authority epoch to conceal private results on the first public render", async () => {
    const renders: InvestigationLabelSearchController[] = [];
    const empty = page({
      items: [], labelFacet: { state: "complete", top: [], capped: false },
      hiddenArchivedCount: 0, nextCursor: null,
    });
    let response = page();
    const fetch = vi.spyOn(globalThis, "fetch").mockImplementation(async (path) => {
      if (path === "/api/cases") return json(makeCaseList());
      if (path === "/api/cases/label-search") return json(response);
      throw new Error("Unexpected fixture request");
    });
    function Probe() {
      const { presentationScopeKey, capabilities } = useInvestigationRuntime();
      renders.push(useInvestigationLabelSearch({
        ...base, scopeKey: presentationScopeKey, canRead: capabilities.canRead,
      }));
      return null;
    }
    function tree(authorityKey: string, capabilities: string[]) {
      return (
        <InvestigationRuntimeProvider
          identityKey="actor-a" authorityKey={authorityKey} capabilities={capabilities}
          readOnly={false} active focusCaseId={null} isInvestigationLocation onOpenCreated={() => undefined}
        >
          <Probe />
        </InvestigationRuntimeProvider>
      );
    }
    const view = render(tree("private", ["investigation:read", "evidence:private:read"]));
    await waitFor(() => expect(renders.at(-1)?.status).toBe("ready"));
    const prior = renders.at(-1)!;
    const mark = renders.length;
    response = empty;
    view.rerender(tree("public", ["investigation:read"]));
    expect(renders[mark]).toEqual(loading);
    await waitFor(() => expect(renders.at(-1)).toMatchObject({
      status: "empty", items: [], labelFacet: empty.labelFacet, hiddenArchivedCount: 0,
    }));
    const count = fetch.mock.calls.length;
    view.rerender(tree("revoked", []));
    act(() => { prior.loadMore!(); prior.retry!(); });
    expect(renders.at(-1)).toEqual({ status: "denied", loadMore: null, retry: null });
    expect(fetch).toHaveBeenCalledTimes(count);
  });

  it("keeps label text and private cursors inside the POST body through paging", async () => {
    const fetch = vi.spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(json(page()))
      .mockResolvedValueOnce(json(page({ items: [makeSparseImportedCase()], nextCursor: null })));
    const storage = vi.spyOn(Storage.prototype, "setItem");
    const push = vi.spyOn(history, "pushState");
    const replace = vi.spyOn(history, "replaceState");
    const logs = (["log", "info", "debug", "warn", "error"] as const).map((key) => vi.spyOn(console, key));
    const { result } = renderHook(() => useInvestigationLabelSearch(base));
    await waitFor(() => expect(result.current.status).toBe("ready"));
    act(() => result.current.loadMore!());
    await waitFor(() => expect(result.current).toMatchObject({ status: "ready", hasMore: false }));
    expect(fetch.mock.calls.map(([path, init]) => [path, init?.method, JSON.parse(String(init?.body))]))
      .toEqual([
        ["/api/cases/label-search", "POST", query],
        ["/api/cases/label-search", "POST", { ...query, cursor }],
      ]);
    expect(result.current).not.toHaveProperty("nextCursor");
    for (const observer of [storage, push, replace, ...logs]) expect(observer).not.toHaveBeenCalled();
  });

  it.each([
    ["disabled", { enabled: false }, "idle"],
    ["denied", { canRead: false }, "denied"],
    ["missing a scope", { scopeKey: "" }, "denied"],
    ["closed", { query: null }, "idle"],
    ["untrimmed", { query: { label: " padded" } }, "invalid"],
    ["invalid filter", { query: { label, limit: 101 } }, "invalid"],
    ["caller-supplied continuation", { query: { label, cursor } }, "invalid"],
  ] as const)("sends zero requests while %s and reads once when admitted", async (_name, change, status) => {
    const search = mockSearch().mockResolvedValue(gatewayOk(page()));
    const initialProps: UseInvestigationLabelSearchOptions = { ...base, ...change };
    const { result, rerender } = renderHook(useInvestigationLabelSearch, { initialProps });
    expect(result.current).toEqual({ status, loadMore: null, retry: null });
    expect(search).not.toHaveBeenCalled();
    rerender(base);
    await waitFor(() => expect(result.current.status).toBe("ready"));
    expect(search).toHaveBeenCalledTimes(1);
  });

  it("continues a protected read and recovers from a rejected HTTP cursor without mixing pages", async () => {
    const fresh = page({ items: [makeSparseImportedCase()], nextCursor: null });
    const fetch = vi.spyOn(globalThis, "fetch")
      .mockResolvedValueOnce(json(page()))
      .mockResolvedValueOnce(json({ error: "stale_cursor" }, 400))
      .mockResolvedValueOnce(json(fresh));
    const { result } = renderHook(() => useInvestigationLabelSearch(base));
    await waitFor(() => expect(result.current.status).toBe("ready"));
    act(() => result.current.loadMore!());
    await waitFor(() => expect(result.current).toMatchObject({
      status: "ready", items: fresh.items, restarted: true, hasMore: false,
    }));
    expect(fetch.mock.calls.map(([, init]) => JSON.parse(String(init?.body))))
      .toEqual([query, { ...query, cursor }, query]);
  });

  it("distinguishes an unselected, unavailable facet from a failure and an invalid label", async () => {
    const search = mockSearch().mockResolvedValue(gatewayOk(page({
      label: null, labelFacet: { state: "unavailable" }, items: [], nextCursor: null,
    })));
    const { result } = renderHook(() => useInvestigationLabelSearch({ ...base, query: { label: null } }));
    await waitFor(() => expect(result.current).toMatchObject({
      status: "empty", items: [], labelFacet: { state: "unavailable" }, hasMore: false, loadMore: null,
    }));
    expect(search.mock.calls[0]?.[0]).toMatchObject({ label: null, cursor: null });
  });

  it.each([
    ["identity", { scopeKey: "actor-b:reader:private" }, "loading"],
    ["authority", { scopeKey: "actor-a:editor:private" }, "loading"],
    ["private-read", { scopeKey: "actor-a:reader:public" }, "loading"],
    ["exact label", { query: { ...base.query, label: label.toLowerCase() } }, "loading"],
    ["collection filter", { query: { ...base.query, includeArchived: true } }, "loading"],
    ["page size", { query: { ...base.query, limit: 1 } }, "loading"],
    ["disabled", { enabled: false }, "idle"],
    ["read revoked", { canRead: false }, "denied"],
    ["invalid input", { query: { label: "" } }, "invalid"],
  ] as const)("conceals rows, facets, counts and actions before effects on %s change", async (_name, change, status) => {
    const search = mockSearch().mockResolvedValueOnce(gatewayOk(page()));
    const renders: InvestigationLabelSearchController[] = [];
    function Probe({ retained, ...props }: UseInvestigationLabelSearchOptions & {
      retained?: InvestigationLabelSearchController;
    }) {
      const state = useInvestigationLabelSearch(props);
      renders.push(state);
      useLayoutEffect(() => {
        retained?.loadMore?.();
        retained?.retry?.();
      }, [retained]);
      return null;
    }
    const view = render(<Probe {...base} />);
    await waitFor(() => expect(renders.at(-1)?.status).toBe("ready"));
    const retained = renders.at(-1)!;
    expect(retained).toMatchObject({
      items: page().items, labelFacet: page().labelFacet, hiddenArchivedCount: 3,
      hasMore: true, loadMore: expect.any(Function), retry: expect.any(Function),
    });
    const mark = renders.length;
    view.rerender(<Probe {...base} {...change} retained={retained} />);
    expect(renders[mark]).toEqual({ status, loadMore: null, retry: null });
    expect(search).toHaveBeenCalledTimes(status === "loading" ? 2 : 1);
    expect(search.mock.calls.every(([input]) => input.cursor === null)).toBe(true);
    expect(search.mock.calls[0]?.[1].signal.aborted).toBe(true);
  });

  it("conceals a previous error and disarms retained retry before replacement effects", async () => {
    const search = mockSearch().mockRejectedValueOnce(new Error("synthetic failure"));
    const renders: InvestigationLabelSearchController[] = [];
    function Probe({ scopeKey, retry }: { scopeKey: string; retry?: () => void }) {
      const state = useInvestigationLabelSearch({ ...base, scopeKey });
      renders.push(state);
      useLayoutEffect(() => { retry?.(); }, [retry]);
      return null;
    }
    const view = render(<Probe scopeKey="a" />);
    await waitFor(() => expect(renders.at(-1)?.status).toBe("transport-failure"));
    const retry = renders.at(-1)!.retry!;
    const mark = renders.length;
    view.rerender(<Probe scopeKey="b" retry={retry} />);
    expect(renders[mark]).toEqual(loading);
    expect(search).toHaveBeenCalledTimes(2);
  });

  it("never reactivates retained handlers across A to B to A, even with another valid cursor", async () => {
    const search = mockSearch().mockResolvedValue(gatewayOk(page()));
    const { result, rerender, unmount } = renderHook(useInvestigationLabelSearch, { initialProps: base });
    await waitFor(() => expect(result.current.status).toBe("ready"));
    const old = result.current;
    rerender({ ...base, scopeKey: "actor-b" });
    await waitFor(() => expect(result.current.status).toBe("ready"));
    rerender(base);
    await waitFor(() => expect(result.current.status).toBe("ready"));
    act(() => { old.loadMore!(); old.retry!(); });
    expect(search).toHaveBeenCalledTimes(3);
    const current = result.current;
    unmount();
    current.loadMore!();
    current.retry!();
    expect(search).toHaveBeenCalledTimes(3);
  });

  it.each(["success", "failure", "rejection", "stale cursor"])(
    "aborts and ignores late %s from an old continuation across A to B to A", async (outcome) => {
      const continuation = createDeferred<PageResult>();
      const replacement = createDeferred<PageResult>();
      const last = page({ items: [makeSparseImportedCase()], nextCursor: null, hiddenArchivedCount: 0 });
      const search = mockSearch()
        .mockResolvedValueOnce(gatewayOk(page()))
        .mockReturnValueOnce(continuation.promise)
        .mockReturnValueOnce(replacement.promise)
        .mockResolvedValueOnce(gatewayOk(last));
      const { result, rerender } = renderHook(useInvestigationLabelSearch, { initialProps: base });
      await waitFor(() => expect(result.current.status).toBe("ready"));
      act(() => result.current.loadMore!());
      rerender({ ...base, scopeKey: "actor-b" });
      expect(search.mock.calls[1]?.[1].signal.aborted).toBe(true);
      rerender(base);
      expect(search.mock.calls[2]?.[1].signal.aborted).toBe(true);
      await waitFor(() => expect(result.current).toMatchObject({ status: "ready", items: last.items }));
      const current = result.current;
      await act(async () => {
        replacement.resolve(gatewayOk(page()));
        if (outcome === "success") continuation.resolve(gatewayOk(page()));
        if (outcome === "failure") continuation.resolve({ ok: false, error: { kind: "network" } });
        if (outcome === "rejection") continuation.reject(new Error("late"));
        if (outcome === "stale cursor") continuation.resolve({ ok: false, error: { kind: "stale_cursor" } });
      });
      expect(result.current).toBe(current);
      expect(search).toHaveBeenCalledTimes(4);
    },
  );

  it("aborts on unmount and never processes a late cursor rejection", async () => {
    const pending = createDeferred<PageResult>();
    const search = mockSearch()
      .mockResolvedValueOnce(gatewayOk(page()))
      .mockReturnValueOnce(pending.promise);
    const { result, unmount } = renderHook(() => useInvestigationLabelSearch(base));
    await waitFor(() => expect(result.current.status).toBe("ready"));
    act(() => result.current.loadMore!());
    unmount();
    expect(search.mock.calls[1]?.[1].signal.aborted).toBe(true);
    await act(async () => pending.resolve({ ok: false, error: { kind: "stale_cursor" } }));
    expect(search).toHaveBeenCalledTimes(2);
  });

  it("deduplicates case IDs, keeps server order and takes only the latest counts and facet", async () => {
    const more = page({
      items: [makePopulatedCase(), makeSparseImportedCase()],
      labelFacet: { state: "unavailable" }, nextCursor: null, hiddenArchivedCount: 1,
    });
    const search = mockSearch().mockResolvedValueOnce(gatewayOk(page())).mockResolvedValueOnce(gatewayOk(more));
    const { result, rerender } = renderHook(useInvestigationLabelSearch, { initialProps: base });
    await waitFor(() => expect(result.current.status).toBe("ready"));
    rerender({ ...base, query: { ...base.query, q: " checkout " } });
    expect(search).toHaveBeenCalledTimes(1);
    const first = result.current;
    act(() => { first.loadMore!(); first.loadMore!(); first.retry!(); });
    await waitFor(() => expect(result.current).toMatchObject({
      status: "ready", items: more.items, labelFacet: more.labelFacet,
      hiddenArchivedCount: 1, hasMore: false, loadMore: null, restarted: false,
    }));
    expect(search.mock.calls.map(([input]) => input)).toEqual([query, { ...query, cursor }]);
  });

  it.each(["stale_cursor", "malformed_cursor"] as const)(
    "discards accumulated rows and facets for %s and restarts the current query once", async (kind) => {
      const restart = createDeferred<PageResult>();
      const third = "opaque_page_three";
      const more = page({ items: [makeSparseImportedCase()], nextCursor: third });
      const fresh = page({
        items: [{ ...makePopulatedCase(), id: "fresh-case" }], nextCursor: null,
        labelFacet: { state: "complete", top: [{ label, count: 1 }], capped: false },
        hiddenArchivedCount: 0,
      });
      const search = mockSearch()
        .mockResolvedValueOnce(gatewayOk(page()))
        .mockResolvedValueOnce(gatewayOk(more))
        .mockResolvedValueOnce({ ok: false, error: { kind } })
        .mockReturnValueOnce(restart.promise);
      const { result } = renderHook(() => useInvestigationLabelSearch(base));
      await waitFor(() => expect(result.current.status).toBe("ready"));
      act(() => result.current.loadMore!());
      await waitFor(() => expect(result.current).toMatchObject({ items: [makePopulatedCase(), makeSparseImportedCase()] }));
      const previous = result.current;
      act(() => previous.loadMore!());
      await waitFor(() => expect(search).toHaveBeenCalledTimes(4));
      expect(result.current).toEqual(loading);
      act(() => { previous.retry!(); previous.loadMore!(); });
      await act(async () => restart.resolve(gatewayOk(fresh)));
      expect(result.current).toMatchObject({
        status: "ready", items: fresh.items, hiddenArchivedCount: 0, labelFacet: fresh.labelFacet,
        restarted: true, hasMore: false, loadMore: null,
      });
      expect(search.mock.calls.map(([input]) => input))
        .toEqual([query, { ...query, cursor }, { ...query, cursor: third }, query]);
    },
  );

  it.each(["restart", "later continuation"])("surfaces a second cursor rejection on %s without looping", async (when) => {
    const search = mockSearch()
      .mockResolvedValueOnce(gatewayOk(page()))
      .mockResolvedValueOnce({ ok: false, error: { kind: "stale_cursor" } });
    if (when === "later continuation") search.mockResolvedValueOnce(gatewayOk(page()));
    search.mockResolvedValueOnce({ ok: false, error: { kind: "malformed_cursor" } });
    const { result } = renderHook(() => useInvestigationLabelSearch(base));
    await waitFor(() => expect(result.current.status).toBe("ready"));
    act(() => result.current.loadMore!());
    if (when === "later continuation") {
      await waitFor(() => expect(result.current).toMatchObject({ status: "ready", restarted: true }));
      act(() => result.current.loadMore!());
    }
    await waitFor(() => expect(result.current).toEqual({
      status: "malformed", loadMore: null, retry: expect.any(Function),
    }));
    expect(search.mock.calls.map(([input]) => input.cursor))
      .toEqual(when === "restart" ? [null, cursor, null] : [null, cursor, null, cursor]);
  });

  it("aborts a pending restart on query change and never publishes its result", async () => {
    const restart = createDeferred<PageResult>();
    const next = page({ label: "next", items: [], nextCursor: null });
    const search = mockSearch()
      .mockResolvedValueOnce(gatewayOk(page()))
      .mockResolvedValueOnce({ ok: false, error: { kind: "stale_cursor" } })
      .mockReturnValueOnce(restart.promise)
      .mockResolvedValueOnce(gatewayOk(next));
    const { result, rerender } = renderHook(useInvestigationLabelSearch, { initialProps: base });
    await waitFor(() => expect(result.current.status).toBe("ready"));
    act(() => result.current.loadMore!());
    await waitFor(() => expect(search).toHaveBeenCalledTimes(3));
    rerender({ ...base, query: { ...base.query, label: "next" } });
    expect(search.mock.calls[2]?.[1].signal.aborted).toBe(true);
    await waitFor(() => expect(result.current.status).toBe("empty"));
    await act(async () => restart.resolve(gatewayOk(page())));
    expect(result.current).toMatchObject({ status: "empty", items: [], restarted: false });
  });

  it("rejects a gateway page for a different exact label before publishing its facet", async () => {
    mockSearch().mockResolvedValueOnce(gatewayOk(page({ label: label.toLowerCase() })));
    const { result } = renderHook(() => useInvestigationLabelSearch(base));
    await waitFor(() => expect(result.current).toEqual({
      status: "malformed", loadMore: null, retry: expect.any(Function),
    }));
  });

  it("drops label results on failed refresh and retries the same query from page one", async () => {
    const search = mockSearch()
      .mockResolvedValueOnce(gatewayOk(page()))
      .mockResolvedValueOnce({ ok: false, error: { kind: "network" } })
      .mockResolvedValueOnce(gatewayOk(page({ items: [], nextCursor: null })));
    const { result } = renderHook(() => useInvestigationLabelSearch(base));
    await waitFor(() => expect(result.current.status).toBe("ready"));
    const old = result.current;
    act(() => old.retry!());
    await waitFor(() => expect(result.current).toEqual({
      status: "transport-failure", loadMore: null, retry: expect.any(Function),
    }));
    act(() => { old.loadMore!(); result.current.retry!(); });
    await waitFor(() => expect(result.current.status).toBe("empty"));
    expect(search.mock.calls.map(([input]) => input)).toEqual([query, query, query]);
  });

  it.each([
    [400, "invalid"], [401, "denied"], [403, "denied"], [503, "transport-failure"], [200, "malformed"],
  ] as const)("publishes a bounded state for HTTP %i with an invalid page", async (code, status) => {
    const fetch = vi.spyOn(globalThis, "fetch").mockResolvedValue(json({ error: "invalid_query" }, code));
    const { result } = renderHook(() => useInvestigationLabelSearch(base));
    const retry = status === "denied" || status === "invalid" ? null : expect.any(Function);
    await waitFor(() => expect(result.current).toEqual({ status, loadMore: null, retry }));
    expect(fetch).toHaveBeenCalledTimes(1);
  });
});
