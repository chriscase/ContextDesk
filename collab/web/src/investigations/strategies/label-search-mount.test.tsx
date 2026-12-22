import { act, cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { useLayoutEffect, type ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { DEFAULT_COLLECTION_QUERY, type CollectionQueryLocation } from "../../app-location.js";
import {
  InvestigationRuntimeProvider,
  type InvestigationCollectionPageV1,
  type InvestigationLabelSearchPageV1,
  type InvestigationLabelSearchQueryV1,
} from "../runtime/public.js";
import { createDeferred, makeCaseList, makePopulatedCase, makeSparseImportedCase } from "../runtime/testkit/index.js";
import type { InvestigationStrategyComponent } from "./contract.js";
import { InvestigationFirstStrategy } from "./investigation-first/InvestigationFirstStrategy.js";
import { KeystoneStrategy } from "./keystone/KeystoneStrategy.js";
import * as shared from "./shared/index.js";

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

const label = "disk-full";
const typed = "Réseau / Synthetic?exact=Case";
const first = { ...makePopulatedCase(), title: "First label match" };
const second = { ...makeSparseImportedCase(), title: "Second label match" };
const openName = "Search by evidence label";
const facetName = "disk-full, 2 investigations";
const button = (name: string | RegExp) => screen.getByRole("button", { name });
const findButton = (name: string | RegExp) => screen.findByRole("button", { name });
const editor = () => screen.getByRole("textbox", { name: "Evidence label" });
const group = () => screen.getByRole("group", { name: "Evidence label search" });
const status = () => within(group()).getByRole("status").textContent;

function json(body: unknown, code = 200) {
  return new Response(JSON.stringify(body), {
    status: code,
    headers: { "content-type": "application/json", "cache-control": "no-store" },
  });
}

function ordinaryPage(more: boolean) {
  return json({
    schemaId: "cd-collab.investigation_collection_page.v1",
    items: [{
      ...makePopulatedCase(),
      id: more ? "ordinary-2" : "ordinary-1",
      title: more ? "Ordinary continuation" : "Ordinary record",
    }],
    nextCursor: more ? null : "ordinary_next",
    hiddenArchivedCount: 7,
    facets: {
      status: { top: [{ key: "monitoring", count: 2 }], otherCount: 0 },
      entity: { top: [], otherCount: 0 },
      impactIdentity: { top: [], otherCount: 0 },
      contributor: { top: [], otherCount: 0 },
    },
  } satisfies InvestigationCollectionPageV1);
}

function labelPage(query: InvestigationLabelSearchQueryV1, overrides: Partial<InvestigationLabelSearchPageV1> = {}) {
  return json({
    schemaId: "cd-collab.investigation_label_search_page.v1",
    label: query.label,
    items: query.cursor ? [second] : [first],
    nextCursor: query.cursor || query.label !== label ? null : "label_next",
    hiddenArchivedCount: 7,
    labelFacet: { state: "complete", top: [{ label, count: 2 }], capped: false },
    ...overrides,
  } satisfies InvestigationLabelSearchPageV1);
}

interface Scope {
  id?: string;
  identityKey?: string;
  authority?: string;
  canRead?: boolean;
  privateRead?: boolean;
  query?: CollectionQueryLocation | null;
  view?: "overview" | "investigations";
}

function mount(Strategy: InvestigationStrategyComponent, initial: Scope = {}) {
  const onOpenCase = vi.fn();
  const onCollectionQueryChange = vi.fn<(query: CollectionQueryLocation) => void>();
  const respond = vi.fn<(query: InvestigationLabelSearchQueryV1) => Response | Promise<Response>>(labelPage);
  const fetch = vi.spyOn(globalThis, "fetch").mockImplementation(async (path, init) => {
    if (path === "/api/cases") return json(makeCaseList());
    if (String(path).startsWith("/api/cases?")) return ordinaryPage(String(path).includes("cursor=ordinary_next"));
    if (path === "/api/cases/label-search") return respond(JSON.parse(String(init?.body)));
    throw new Error("Unexpected synthetic request");
  });

  // Capture each shell transition before passive effects can clean up a stale render.
  const frames: string[] = [];
  function Observe() {
    useLayoutEffect(() => {
      frames.push(document.body.textContent + Array.from(document.querySelectorAll("input"), input => input.value).join());
    });
    return null;
  }

  function tree({
    id = "reader-a", identityKey = id, authority = "granted", canRead = true, privateRead = true,
    query = DEFAULT_COLLECTION_QUERY, view = "investigations",
  }: Scope) {
    return (
      <InvestigationRuntimeProvider
        identityKey={identityKey}
        identity={{ id, username: id, displayName: id }}
        authorityKey={authority}
        capabilities={canRead ? ["investigation:read", ...(privateRead ? ["evidence:private:read"] : [])] : []}
        active
        readOnly
        focusCaseId={null}
        isInvestigationLocation={view === "investigations"}
        onOpenCreated={onOpenCase}
      >
        <Strategy
          view={view} stage="situation" focusCaseId={null}
          {...(query === null ? {} : { collectionQuery: query })}
          onOpenCase={onOpenCase} onCollectionQueryChange={onCollectionQueryChange}
          onNavigateInvestigation={vi.fn()} onExitFocus={vi.fn()}
        />
        <Observe />
      </InvestigationRuntimeProvider>
    );
  }
  const mounted = render(tree(initial));
  return {
    onOpenCase, onCollectionQueryChange, respond, fetch,
    rerender(scope: Scope) {
      frames.length = 0;
      mounted.rerender(tree(scope));
      return frames[0]!;
    },
  };
}

async function selectFacet() {
  fireEvent.click(button(openName));
  fireEvent.click(await findButton(facetName));
  return findButton(/First label match/u);
}

function submit(text: string) {
  fireEvent.change(editor(), { target: { value: text } });
  fireEvent.keyDown(editor(), { key: "Enter" });
}

// Save the actual row elements, including their click closures. Clicking a
// detached DOM node alone would pass even if the strategy bypassed guarded open.
function retainRows() {
  const Control = shared.EvidenceLabelSearchControl;
  let lastRows: ReactNode;
  vi.spyOn(shared, "EvidenceLabelSearchControl").mockImplementation(props => (
    <Control {...props} renderResults={(items, open) => {
      lastRows = props.renderResults!(items, open);
      return lastRows;
    }} />
  ));
  return () => {
    const rows = lastRows;
    return () => {
      const retained = render(<>{rows}</>);
      fireEvent.click(within(retained.container).getByRole("button", { name: /First label match/u }));
      retained.unmount();
    };
  };
}

describe.each([
  { name: "Investigation First", Strategy: InvestigationFirstStrategy, list: ".investigation-first__list" },
  { name: "Keystone", Strategy: KeystoneStrategy, list: ".keystone-strategy__collection-list" },
])("$name label search", ({ Strategy, list }) => {
  it("opts in after Collection filters, appends protected matches and restores independent ordinary paging", async () => {
    const { fetch, respond, onOpenCase, onCollectionQueryChange } = mount(Strategy);
    const ordinary = await findButton(/Ordinary record/u);
    expect(ordinary.closest(list)).toBeTruthy();
    expect(screen.getByRole("group", { name: "Collection filters" }).nextElementSibling).toBe(group());
    expect(button(openName)).toBeTruthy();
    expect(respond).not.toHaveBeenCalled();
    expect(screen.getByText("1 shown · 7 archived hidden")).toBeTruthy();
    expect(button("Load next page")).toBeTruthy();

    fireEvent.click(button(openName));
    const facet = await findButton(facetName);
    expect(document.activeElement).toBe(editor());
    expect(button(/Ordinary record/u)).toBe(ordinary);
    expect(button("Load next page")).toBeTruthy();
    fireEvent.click(facet);
    const match = await findButton(/First label match/u);
    expect(document.activeElement).toBe(button("Clear label"));
    expect(match.closest(list)).toBeTruthy();
    expect(screen.queryByText(/Ordinary record|7 archived hidden/u)).toBeNull();
    expect(screen.queryByRole("button", { name: "Load next page" })).toBeNull();
    expect(status()).toBe("1 investigation so far with this label on evidence you can see");
    fireEvent.click(match);
    expect(onOpenCase).toHaveBeenCalledExactlyOnceWith(first.id);

    fireEvent.click(button("Load more"));
    const next = await findButton(/Second label match/u);
    expect(next.closest(list)).toBe(button(/First label match/u).closest(list));
    expect(status()).toBe("2 investigations with this label on evidence you can see");
    expect(screen.queryByRole("button", { name: "Load more" })).toBeNull();
    expect(respond.mock.calls.map(([q]) => [q.label, q.cursor])).toEqual([
      [null, null], [label, null], [label, "label_next"],
    ]);
    const posts = fetch.mock.calls.filter(([path]) => path === "/api/cases/label-search");
    expect(posts).toHaveLength(3);
    expect(posts.every(([, init]) => init?.method === "POST" && init.cache === "no-store")).toBe(true);
    const ordinaryReads = () => fetch.mock.calls.filter(([path]) => String(path).startsWith("/api/cases?"));
    expect(ordinaryReads()).toHaveLength(1);

    fireEvent.click(button("Clear label"));
    expect(document.activeElement).toBe(editor());
    expect(button(/Ordinary record/u)).toBeTruthy();
    expect(screen.queryByText(/label match/u)).toBeNull();
    await findButton(facetName);
    fireEvent.click(button("Close label search"));
    expect(document.activeElement).toBe(button(openName));
    expect(screen.getByText("1 shown · 7 archived hidden")).toBeTruthy();
    fireEvent.click(button("Load next page"));
    await findButton(/Ordinary continuation/u);
    expect(ordinaryReads()[1]?.[0]).toContain("cursor=ordinary_next");
    expect(respond).toHaveBeenCalledTimes(4);
    expect(onCollectionQueryChange).not.toHaveBeenCalled();
  });

  it("keeps typed labels out of navigation, storage and shell state while forwarding all ordinary filters", async () => {
    const query: CollectionQueryLocation = {
      q: "queue", status: ["monitoring"], includeArchived: true, entityId: "fixture-entity",
      contributorId: "fixture-actor", recordedFrom: "2026-01-01T00:00:00.000Z", recordedTo: "2026-02-01T00:00:00.000Z",
      impactIdentity: { productName: "Fixture", version: "1", build: "2", component: "worker", environment: "test" },
    };
    const snapshot = () => JSON.stringify([window.location.href, history.state, localStorage, sessionStorage]);
    const before = snapshot();
    const writes = [
      vi.spyOn(history, "pushState"), vi.spyOn(history, "replaceState"), vi.spyOn(Storage.prototype, "setItem"),
    ];
    const { fetch, respond, onCollectionQueryChange, rerender } = mount(Strategy, { query });
    await findButton(/Ordinary record/u);
    fireEvent.click(button(openName));
    await findButton(facetName);
    submit("  " + typed + "  ");
    await findButton(/First label match/u);
    expect(respond.mock.calls[1]?.[0]).toMatchObject({ ...query, label: typed, cursor: null });
    expect(snapshot()).toBe(before);
    const search = screen.getByRole("searchbox", { name: "Search investigations" });
    act(() => search.focus());
    fireEvent.change(search, { target: { value: "queue entry" } });
    const changed = { ...query, q: "queue entry" };
    expect(onCollectionQueryChange).toHaveBeenCalledExactlyOnceWith(changed);
    const frame = rerender({ query: changed });
    expect(frame).toContain(typed);
    expect(frame).not.toContain(first.title);
    expect(document.activeElement).toBe(search);
    await findButton(/First label match/u);
    expect(respond.mock.calls[2]?.[0]).toMatchObject({ ...changed, label: typed, cursor: null });
    fireEvent.click(button("Clear label"));
    await findButton(facetName);
    fireEvent.keyDown(editor(), { key: "Escape" });
    expect(button(openName)).toBeTruthy();
    expect(snapshot()).toBe(before);
    for (const write of writes) expect(write).not.toHaveBeenCalled();
    expect(onCollectionQueryChange).toHaveBeenCalledTimes(1);
    for (const [path] of fetch.mock.calls) expect(decodeURIComponent(String(path))).not.toContain(typed);
  });

  it("revokes retained row clicks across label and identity changes even when the same row returns", async () => {
    const capture = retainRows();
    const { rerender, onOpenCase } = mount(Strategy);
    await selectFacet();
    const previousLabel = capture();
    fireEvent.click(button("Clear label"));
    submit(typed);
    const current = await findButton(/First label match/u);
    previousLabel();
    expect(onOpenCase).not.toHaveBeenCalled();
    fireEvent.click(current);
    expect(onOpenCase).toHaveBeenCalledExactlyOnceWith(first.id);
    const previousReader = capture();
    rerender({ id: "reader-b" });
    rerender({});
    await selectFacet();
    previousReader();
    expect(onOpenCase).toHaveBeenCalledTimes(1);
  });

  it("keeps archive admission above results and restarts the selected label at page one on a filter change", async () => {
    const { rerender, respond, onCollectionQueryChange } = mount(Strategy);
    await selectFacet();
    fireEvent.click(button("Load more"));
    await findButton(/Second label match/u);
    const archive = screen.getByRole("checkbox", { name: "Include archived" });
    expect(archive.compareDocumentPosition(group()) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    fireEvent.click(archive);
    const query = { ...DEFAULT_COLLECTION_QUERY, includeArchived: true };
    expect(onCollectionQueryChange).toHaveBeenCalledExactlyOnceWith(query);
    const frame = rerender({ query });
    expect(frame).toContain(label);
    expect(frame).not.toMatch(/label match|with this label|Load more/u);
    await findButton(/First label match/u);
    expect(screen.queryByText(second.title)).toBeNull();
    expect(respond).toHaveBeenCalledTimes(4);
    expect(respond.mock.calls.at(-1)?.[0]).toMatchObject({ label, cursor: null, includeArchived: true });
  });

  it("discards drafts and rejects retained facet actions when the ordinary filters change and return", async () => {
    const controls = vi.spyOn(shared, "EvidenceLabelSearchControl");
    const { rerender, respond } = mount(Strategy);
    fireEvent.click(button(openName));
    await findButton(facetName);
    fireEvent.change(editor(), { target: { value: typed } });
    const retained = controls.mock.calls.at(-1)![0].onQueryChange;
    const frame = rerender({ query: { ...DEFAULT_COLLECTION_QUERY, q: "queue" } });
    expect(frame).not.toContain(typed);
    expect(frame).not.toContain(label);
    await findButton(facetName);
    rerender({});
    await findButton(facetName);
    act(() => retained({ label }));
    expect(respond.mock.calls.map(([query]) => query.label)).toEqual([null, null, null]);
    expect((editor() as HTMLInputElement).value).toBe("");
  });

  it.each([
    { change: "identity", scope: { id: "reader-b" } },
    { change: "identity ID alone", scope: { id: "reader-b", identityKey: "reader-a" } },
    { change: "authority", scope: { authority: "changed" } },
    { change: "private read", scope: { privateRead: false } },
    { change: "read denial", scope: { canRead: false } },
    { change: "disabled collection", scope: { query: null } },
  ])("closes before passive cleanup and stays closed on $change A → B → A", async ({ scope }) => {
    const { rerender, respond } = mount(Strategy);
    await selectFacet();
    expect(status()).toContain("so far");
    const changed = rerender(scope);
    const restored = rerender({});
    for (const frame of [changed, restored]) {
      expect(frame).not.toMatch(/disk-full|label match|Clear label|Load more|with this label|Searching…/u);
    }
    expect(restored).toContain(openName);
    expect(button(openName)).toBeTruthy();
    expect(respond).toHaveBeenCalledTimes(2);
  });

  it("drops the previous editor, facets and in-flight results on a private-read change", async () => {
    const { rerender, respond } = mount(Strategy);
    fireEvent.click(button(openName));
    await findButton(facetName);
    fireEvent.change(editor(), { target: { value: typed } });
    const changed = rerender({ privateRead: false });
    expect(changed).not.toContain(typed);
    expect(changed).not.toMatch(/disk-full|Labels on investigations/u);
    expect(changed).toContain(openName);
    fireEvent.click(button(openName));
    const facet = await findButton(facetName);
    const late = createDeferred<Response>();
    respond.mockReturnValueOnce(late.promise);
    fireEvent.click(facet);
    expect(status()).toBe("Searching…");
    rerender({});
    await act(async () => late.resolve(labelPage(respond.mock.calls.at(-1)![0])));
    expect(button(openName)).toBeTruthy();
    expect(screen.queryByText(/label match|disk-full/u)).toBeNull();
    expect(respond).toHaveBeenCalledTimes(3);
  });

  it.each([{ canRead: false }, { query: null }, { view: "overview" as const }])(
    "sends no label requests and renders no control outside a readable collection %o",
    async (initial) => {
      const { respond } = mount(Strategy, initial);
      await act(async () => {});
      expect(screen.queryByRole("group", { name: "Evidence label search" })).toBeNull();
      expect(respond).not.toHaveBeenCalled();
    },
  );

  it("removes a denied search and does not resubmit its label when ordinary filters change", async () => {
    const { rerender, respond } = mount(Strategy);
    fireEvent.click(button(openName));
    const facet = await findButton(facetName);
    respond.mockReturnValueOnce(json({}, 403));
    await act(async () => { fireEvent.click(facet); });
    expect(screen.queryByRole("group", { name: "Evidence label search" })).toBeNull();
    rerender({ query: { ...DEFAULT_COLLECTION_QUERY, q: "queue" } });
    expect(respond).toHaveBeenCalledTimes(2);
    rerender({ authority: "new-grant" });
    expect(button(openName)).toBeTruthy();
  });

  it("keeps a stale restart separate from failures and retries transport only on request", async () => {
    const { respond } = mount(Strategy);
    await selectFacet();
    respond.mockReturnValueOnce(json({ error: "stale_cursor" }, 400))
      .mockImplementationOnce(query => labelPage(query, { items: [second] }));
    fireEvent.click(button("Load more"));
    await findButton(/Second label match/u);
    expect(status()).toContain("Results changed, so the list started again from the top.");
    expect(screen.queryByText(first.title)).toBeNull();
    expect(respond.mock.calls.map(([q]) => q.cursor)).toEqual([null, null, "label_next", null]);
    respond.mockReturnValueOnce(json({}, 503));
    fireEvent.click(button("Load more"));
    await findButton("Try again");
    expect(within(group()).getByRole("alert").textContent).toContain("Couldn't reach the server.");
    expect(screen.queryByText(/label match|Ordinary record/u)).toBeNull();
    expect(respond).toHaveBeenCalledTimes(5);
    fireEvent.click(button("Try again"));
    await findButton(/First label match/u);
    expect(respond).toHaveBeenCalledTimes(6);
    expect(respond.mock.calls.at(-1)?.[0]).toMatchObject({ label, cursor: null });
  });
});
